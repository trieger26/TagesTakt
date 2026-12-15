import { defineConfig } from 'vitest/config';
import { loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import {
  extractOpenGraphFromHtml,
  extractYouTubeChannelIdFromHtml,
  extractYouTubeVideoIdsFromXml,
  isSafePublicHttpUrl,
  type LinkPreviewMetadata,
} from './src/lib/linkPreviewCore';
import {
  APIFY_ACTOR_IDS,
  buildApifyActorPayload,
  parseExternalDealsPayload,
  type AldiRegion,
  type SupermarketDealsProvider,
} from './src/lib/supermarketDealsFeed';
import { MEAL_PHOTO_GEMINI_PROMPT, parseGeminiMealPhotoJson } from './src/lib/foodLog';
import {
  extractYouTubeRssVideos,
  extractYouTubeSearchVideosFromHtml,
  extractYouTubeSearchVideosFromInnerTubeJson,
  mergeVideosWithCreatorPriority,
  scoreVideoRelevanceForQuery,
} from './src/lib/youtubeSearchCore';
import type { YouTubeSearchVideo } from './src/types/training';

const YOUTUBE_CONSENT_COOKIE = 'SOCS=CAESHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmRlIAEaBgiAo_CmBg';

async function searchYouTubeInnerTube(query: string, limit: number): Promise<YouTubeSearchVideo[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
      method: 'POST',
      signal: controller.signal,
      headers: {
        ...BROWSER_HEADERS,
        'Content-Type': 'application/json',
        Origin: 'https://www.youtube.com',
        Referer: 'https://www.youtube.com/',
        Cookie: YOUTUBE_CONSENT_COOKIE,
      },
      body: JSON.stringify({
        context: {
          client: {
            clientName: 'WEB',
            clientVersion: '2.20241120.01.00',
            hl: 'de',
            gl: 'DE',
          },
        },
        query,
      }),
    });
    if (!res.ok) return [];
    const data = (await res.json()) as unknown;
    return extractYouTubeSearchVideosFromInnerTubeJson(data, limit);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

async function searchYouTubeHtmlFallback(query: string, limit: number): Promise<YouTubeSearchVideo[]> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(
      `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}&hl=de&gl=DE`,
      {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          ...BROWSER_HEADERS,
          Cookie: YOUTUBE_CONSENT_COOKIE,
        },
      },
    );
    if (!res.ok) return [];
    const html = await res.text();
    return extractYouTubeSearchVideosFromHtml(html, limit);
  } catch {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
};

async function fetchTextWithTimeout(url: string, timeoutMs = 8000): Promise<{ text: string; finalUrl: string } | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        ...BROWSER_HEADERS,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
    });
    if (!res.ok) return null;
    return { text: await res.text(), finalUrl: res.url || url };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 7000): Promise<Record<string, unknown> | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: {
        ...BROWSER_HEADERS,
        Accept: 'application/json',
      },
    });
    if (!res.ok) return null;
    return (await res.json()) as Record<string, unknown>;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYouTubeChannelThumbnails(channelUrlOrHtml: string, isHtml = false): Promise<string[]> {
  let channelId: string | null = null;
  if (isHtml) {
    channelId = extractYouTubeChannelIdFromHtml(channelUrlOrHtml);
  } else {
    const directMatch = channelUrlOrHtml.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);
    if (directMatch?.[1]) {
      channelId = directMatch[1];
    } else if (isSafePublicHttpUrl(channelUrlOrHtml)) {
      const page = await fetchTextWithTimeout(channelUrlOrHtml);
      if (page) {
        channelId = extractYouTubeChannelIdFromHtml(page.text);
      }
    }
  }

  if (!channelId) return [];
  const feed = await fetchTextWithTimeout(
    `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
    6000,
  );
  if (!feed) return [];
  return extractYouTubeVideoIdsFromXml(feed.text, 18).map(
    (id) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`,
  );
}

function dedupeUrls(urls: Array<string | null | undefined>, limit = 24): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const url of urls) {
    if (!url || seen.has(url) || out.length >= limit) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

async function resolveLinkPreview(targetUrl: string): Promise<LinkPreviewMetadata> {
  const lower = targetUrl.toLowerCase();

  // 1. YouTube Video / Shorts über oEmbed + alle aktuellen Videos dieses Kanals für Zufalls-Bilder!
  if (
    (lower.includes('youtube.com/watch') ||
      lower.includes('youtu.be/') ||
      lower.includes('youtube.com/shorts/')) &&
    isSafePublicHttpUrl(targetUrl)
  ) {
    const oembed = await fetchJsonWithTimeout(
      `https://www.youtube.com/oembed?url=${encodeURIComponent(targetUrl)}&format=json`,
    );
    if (oembed) {
      const mainThumb = typeof oembed.thumbnail_url === 'string' ? oembed.thumbnail_url : null;
      const authorUrl = typeof oembed.author_url === 'string' ? oembed.author_url : null;
      const channelThumbs = authorUrl ? await fetchYouTubeChannelThumbnails(authorUrl, false) : [];
      const candidates = dedupeUrls([mainThumb, ...channelThumbs]);
      return {
        title: typeof oembed.title === 'string' ? oembed.title : null,
        creatorName: typeof oembed.author_name === 'string' ? oembed.author_name : null,
        imageUrl: candidates[0] ?? null,
        imageCandidates: candidates,
        description: null,
      };
    }
  }

  // 2. TikTok über offizielles oEmbed
  if (lower.includes('tiktok.com/') && isSafePublicHttpUrl(targetUrl)) {
    const oembed = await fetchJsonWithTimeout(
      `https://www.tiktok.com/oembed?url=${encodeURIComponent(targetUrl)}`,
    );
    if (oembed && typeof oembed.thumbnail_url === 'string') {
      return {
        title: typeof oembed.title === 'string' ? oembed.title : null,
        creatorName: typeof oembed.author_name === 'string' ? oembed.author_name : null,
        imageUrl: oembed.thumbnail_url,
        imageCandidates: [oembed.thumbnail_url],
        description: null,
      };
    }
  }

  // 3. Allgemeines HTML + OpenGraph + (bei YouTube-Kanälen) RSS-Feed für 15+ verschiedene Bilder!
  const page = await fetchTextWithTimeout(targetUrl, 8000);
  if (!page) {
    return {
      title: null,
      creatorName: null,
      imageUrl: null,
      imageCandidates: [],
      description: null,
    };
  }

  const parsed = extractOpenGraphFromHtml(page.text, page.finalUrl);
  if (lower.includes('youtube.com')) {
    const feedThumbs = await fetchYouTubeChannelThumbnails(page.text, true);
    const merged = dedupeUrls([...parsed.imageCandidates, ...feedThumbs]);
    return {
      ...parsed,
      imageUrl: merged[0] ?? parsed.imageUrl,
      imageCandidates: merged,
    };
  }

  return parsed;
}

function linkPreviewDevPlugin(): Plugin {
  return {
    name: 'tagestakt-link-preview',
    configureServer(server) {
      server.middlewares.use('/api/link-preview', async (req, res) => {
        try {
          const reqUrl = new URL(req.url ?? '', 'http://localhost');
          const targetUrl = reqUrl.searchParams.get('url') ?? '';
          if (!isSafePublicHttpUrl(targetUrl)) {
            res.statusCode = 400;
            res.setHeader('Content-Type', 'application/json');
            res.end(JSON.stringify({ error: 'Ungültige oder nicht erlaubte URL.' }));
            return;
          }

          const metadata = await resolveLinkPreview(targetUrl);
          res.statusCode = 200;
          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify(metadata));
        } catch (err) {
          res.statusCode = 502;
          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              error: err instanceof Error ? err.message : 'Vorschau konnte nicht geladen werden.',
            }),
          );
        }
      });

      server.middlewares.use('/api/image-proxy', async (req, res) => {
        try {
          const reqUrl = new URL(req.url ?? '', 'http://localhost');
          const imageUrl = reqUrl.searchParams.get('url') ?? '';
          if (!isSafePublicHttpUrl(imageUrl)) {
            res.statusCode = 400;
            res.end('Invalid URL');
            return;
          }

          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 8000);
          try {
            const upstream = await fetch(imageUrl, {
              signal: controller.signal,
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
              },
            });
            if (!upstream.ok) {
              res.statusCode = upstream.status;
              res.end('Upstream error');
              return;
            }
            const contentType = upstream.headers.get('content-type') ?? 'image/jpeg';
            if (!contentType.startsWith('image/')) {
              res.statusCode = 415;
              res.end('Not an image');
              return;
            }
            const buffer = Buffer.from(await upstream.arrayBuffer());
            res.statusCode = 200;
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'private, max-age=300');
            res.end(buffer);
          } finally {
            clearTimeout(timer);
          }
        } catch {
          res.statusCode = 502;
          res.end('Proxy error');
        }
      });

      // Phase 3 / Option B: Live-Supermarkt-Angebote (KaufDA / DE-Supermärkte via Apify Free-Tier)
      server.middlewares.use('/api/supermarket-deals', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Nur POST erlaubt.' }));
          return;
        }

        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) {
            chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
          }
          const rawBody = Buffer.concat(chunks).toString('utf-8');
          const body = (rawBody ? JSON.parse(rawBody) : {}) as {
            provider?: SupermarketDealsProvider;
            apifyToken?: string;
            postalCode?: string;
            city?: string;
            aldiRegion?: AldiRegion;
            preferredStores?: string[];
            keywords?: string[];
          };

          const envVars = loadEnv(server.config.mode, process.cwd(), '');
          const token = String(
            body.apifyToken || envVars.APIFY_API_TOKEN || process.env.APIFY_API_TOKEN || '',
          ).trim();

          if (!token) {
            res.statusCode = 400;
            res.end(
              JSON.stringify({
                error:
                  'Bitte hinterlege zuerst deinen kostenlosen Apify API-Token (entweder direkt hier im Einrichtungsfeld oder in deiner .env als APIFY_API_TOKEN=...).',
              }),
            );
            return;
          }

          const provider: SupermarketDealsProvider =
            body.provider === 'kaufda' ? 'kaufda' : 'marktguru';
          const actorId = APIFY_ACTOR_IDS[provider];
          const preferredStores = Array.isArray(body.preferredStores)
            ? body.preferredStores
            : ['Penny', 'Aldi', 'Rewe', 'Lidl'];
          const actorInput = buildApifyActorPayload({
            provider,
            postalCode: String(body.postalCode || '60311'),
            city: String(body.city || 'Frankfurt'),
            aldiRegion: body.aldiRegion === 'aldi-nord' ? 'aldi-nord' : 'aldi-sued',
            preferredStores,
            keywords: Array.isArray(body.keywords) ? body.keywords : [],
          });

          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 55000);
          try {
            const url = `https://api.apify.com/v2/acts/${encodeURIComponent(actorId)}/run-sync-get-dataset-items?token=${encodeURIComponent(token)}&timeout=45&memory=512`;
            const upstream = await fetch(url, {
              method: 'POST',
              signal: controller.signal,
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(actorInput),
            });

            if (!upstream.ok) {
              const errText = await upstream.text().catch(() => '');
              res.statusCode = upstream.status;
              res.end(
                JSON.stringify({
                  error:
                    upstream.status === 401
                      ? 'Der Apify API-Token wurde abgelehnt (401). Bitte prüfe deinen Token unter console.apify.com.'
                      : `Apify-Abruf fehlgeschlagen (HTTP ${upstream.status}): ${errText.slice(0, 220)}`,
                }),
              );
              return;
            }

            const rawItems = await upstream.json();
            const deals = parseExternalDealsPayload(rawItems, preferredStores);

            res.statusCode = 200;
            res.end(
              JSON.stringify({
                provider,
                actorId,
                rawCount: Array.isArray(rawItems) ? rawItems.length : 0,
                deals,
              }),
            );
          } finally {
            clearTimeout(timer);
          }
        } catch (err) {
          res.statusCode = 502;
          res.end(
            JSON.stringify({
              error:
                err instanceof Error && err.name === 'AbortError'
                  ? 'Zeitüberschreitung beim Prospekt-Abruf (Apify braucht gelegentlich bis zu 45 Sek. – bitte kurz erneut versuchen).'
                  : err instanceof Error
                    ? err.message
                    : 'Live-Angebote konnten nicht abgerufen werden.',
            }),
          );
        }
      });

      // Phase 3.5: Kostenlose Essensfoto-Kalorienschätzung über Google Gemini API (gemini-2.5-flash, Free Tier)
      server.middlewares.use('/api/analyze-meal-photo', async (req, res) => {
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        if (req.method !== 'POST') {
          res.statusCode = 405;
          res.end(JSON.stringify({ error: 'Nur POST erlaubt.' }));
          return;
        }

        try {
          const chunks: Buffer[] = [];
          let totalBytes = 0;
          const MAX_BYTES = 10 * 1024 * 1024;
          for await (const chunk of req) {
            const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
            totalBytes += buf.length;
            if (totalBytes > MAX_BYTES) {
              res.statusCode = 413;
              res.end(JSON.stringify({ error: 'Das Foto ist zu groß (maximal 10 MB).' }));
              return;
            }
            chunks.push(buf);
          }

          const rawBody = Buffer.concat(chunks).toString('utf-8');
          const body = (rawBody ? JSON.parse(rawBody) : {}) as {
            imageBase64?: string;
            mimeType?: string;
            hint?: string;
          };

          const imageBase64 = String(body.imageBase64 ?? '').trim();
          const mimeType = String(body.mimeType ?? 'image/jpeg').trim() || 'image/jpeg';
          const hint = String(body.hint ?? '').trim();

          if (!imageBase64) {
            res.statusCode = 400;
            res.end(JSON.stringify({ error: 'Bitte wähle zuerst ein Foto aus.' }));
            return;
          }

          const envVars = loadEnv(server.config.mode, process.cwd(), '');
          const apiKey = String(envVars.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim();

          if (!apiKey) {
            res.statusCode = 400;
            res.end(
              JSON.stringify({
                error:
                  'Es ist noch kein kostenloser Google Gemini API-Key hinterlegt (GEMINI_API_KEY in deiner .env). Du kannst die Nährwerte aber jederzeit manuell eintragen.',
              }),
            );
            return;
          }

          const prompt = hint
            ? `${MEAL_PHOTO_GEMINI_PROMPT}\n\nZusätzlicher Hinweis vom Nutzer: ${hint}`
            : MEAL_PHOTO_GEMINI_PROMPT;

          const GEMINI_VISION_MODELS = [
            'gemini-3.5-flash-lite',
            'gemini-2.5-flash-lite',
            'gemini-flash-latest',
          ];

          const controller = new AbortController();
          const timer = setTimeout(() => controller.abort(), 35000);
          try {
            let upstream: Response | null = null;
            let usedModel = GEMINI_VISION_MODELS[0];

            for (const candidateModel of GEMINI_VISION_MODELS) {
              usedModel = candidateModel;
              upstream = await fetch(
                `https://generativelanguage.googleapis.com/v1beta/models/${candidateModel}:generateContent`,
                {
                  method: 'POST',
                  signal: controller.signal,
                  headers: {
                    'Content-Type': 'application/json',
                    'x-goog-api-key': apiKey,
                  },
                  body: JSON.stringify({
                    contents: [
                      {
                        parts: [
                          { text: prompt },
                          { inline_data: { mime_type: mimeType, data: imageBase64 } },
                        ],
                      },
                    ],
                    generationConfig: {
                      temperature: 0.2,
                      responseMimeType: 'application/json',
                    },
                  }),
                },
              );
              if (upstream.status !== 404) {
                break;
              }
            }

            if (!upstream || !upstream.ok) {
              const status = upstream?.status ?? 502;
              const errText = upstream ? await upstream.text().catch(() => '') : '';
              res.statusCode = status;
              res.end(
                JSON.stringify({
                  error:
                    status === 401 || status === 403
                      ? 'Der Google Gemini API-Key wurde abgelehnt. Bitte prüfe GEMINI_API_KEY in deiner .env.'
                      : status === 429
                        ? 'Das kostenlose Gemini-Tageslimit wurde kurzzeitig erreicht. Bitte versuche es gleich nochmal oder trage die Kalorien kurz selbst ein.'
                        : `Gemini-Fotoanalyse fehlgeschlagen (HTTP ${status}): ${errText.slice(0, 220)}`,
                }),
              );
              return;
            }

            const data = (await upstream.json()) as {
              candidates?: Array<{
                content?: { parts?: Array<{ text?: string }> };
              }>;
            };
            const rawText =
              data.candidates?.[0]?.content?.parts
                ?.map((p) => (typeof p.text === 'string' ? p.text : ''))
                .join('\n')
                .trim() ?? '';

            const analysis = parseGeminiMealPhotoJson(rawText);
            res.statusCode = 200;
            res.end(JSON.stringify({ analysis, model: usedModel }));
          } finally {
            clearTimeout(timer);
          }
        } catch (err) {
          res.statusCode = 502;
          res.end(
            JSON.stringify({
              error:
                err instanceof Error && err.name === 'AbortError'
                  ? 'Zeitüberschreitung bei der Foto-Analyse – bitte kurz erneut versuchen.'
                  : err instanceof Error
                    ? err.message
                    : 'Das Foto konnte nicht analysiert werden.',
            }),
          );
        }
      });

      // Phase 4: Kostenlose YouTube-Suche für Influencer-Übungsvideos & Trainings-Playlists (0 €)
      server.middlewares.use('/api/youtube-search', async (req, res) => {
        await handleYouTubeSearchRoute(req, res, server.config.mode);
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use('/api/youtube-search', async (req, res) => {
        await handleYouTubeSearchRoute(req, res, server.config.mode);
      });
    },
  };
}

async function handleYouTubeSearchRoute(
  req: { method?: string; [Symbol.asyncIterator](): AsyncIterableIterator<unknown> },
  res: {
    statusCode: number;
    setHeader: (name: string, value: string) => void;
    end: (body: string) => void;
  },
  modeName: string,
) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.end(JSON.stringify({ error: 'Nur POST erlaubt.' }));
    return;
  }

  try {
    const chunks: Buffer[] = [];
    for await (const chunk of req) {
      chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
    }
    const rawBody = Buffer.concat(chunks).toString('utf-8');
    const body = (rawBody ? JSON.parse(rawBody) : {}) as {
      query?: string;
      mode?: 'exercise' | 'music' | 'influencer';
      creatorName?: string;
      creatorUrl?: string;
      preferredCreators?: Array<{ name?: string; url?: string }>;
      limit?: number;
    };

    const rawQuery = String(body.query ?? '').trim();
    const mode = body.mode ?? 'exercise';
    const creatorName = String(body.creatorName ?? '').trim();
    const creatorUrl = String(body.creatorUrl ?? '').trim();
    const preferredCreators = Array.isArray(body.preferredCreators)
      ? body.preferredCreators
          .map((c) => ({
            name: String(c?.name ?? '').trim(),
            url: String(c?.url ?? '').trim(),
          }))
          .filter((c) => Boolean(c.name))
          .slice(0, 4)
      : [];
    const limit = Math.min(12, Math.max(1, Number(body.limit ?? 8)));

    if (!rawQuery) {
      res.statusCode = 200;
      res.end(JSON.stringify({ videos: [], providerHint: 'Leere Anfrage', preferredHitCount: 0 }));
      return;
    }

    const envVars = loadEnv(modeName, process.cwd(), '');
    const ytApiKey = String(
      envVars.YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY || '',
    ).trim();

    const fetchGeneralByQuery = async (queryText: string, maxCount: number): Promise<YouTubeSearchVideo[]> => {
      const list: YouTubeSearchVideo[] = [];
      const seen = new Set<string>();
      const push = (v: YouTubeSearchVideo) => {
        if (!v.videoId || seen.has(v.videoId)) return;
        seen.add(v.videoId);
        list.push(v);
      };

      if (ytApiKey) {
        const apiUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=${maxCount}&q=${encodeURIComponent(queryText)}&key=${encodeURIComponent(ytApiKey)}`;
        const apiJson = await fetchJsonWithTimeout(apiUrl, 7000);
        const items = Array.isArray(apiJson?.items) ? apiJson.items : [];
        for (const rawItem of items) {
          const item = rawItem as {
            id?: { videoId?: string };
            snippet?: { title?: string; channelTitle?: string };
          };
          const videoId = item.id?.videoId?.trim();
          const title = item.snippet?.title?.trim();
          if (!videoId || !title) continue;
          push({
            videoId,
            title,
            channelName: item.snippet?.channelTitle?.trim() || 'YouTube',
            durationLabel: null,
            thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            source: 'api',
          });
        }
      }

      if (list.length < maxCount) {
        for (const v of await searchYouTubeInnerTube(queryText, maxCount)) {
          if (list.length >= maxCount) break;
          push(v);
        }
      }

      if (list.length < maxCount) {
        for (const v of await searchYouTubeHtmlFallback(queryText, maxCount)) {
          if (list.length >= maxCount) break;
          push(v);
        }
      }

      return list;
    };

    const fetchForSingleCreator = async (
      name: string,
      url: string,
    ): Promise<YouTubeSearchVideo[]> => {
      const candidates: YouTubeSearchVideo[] = [];
      if (url && isSafePublicHttpUrl(url) && url.toLowerCase().includes('youtube')) {
        let channelId: string | null = null;
        const directMatch = url.match(/youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/);
        if (directMatch?.[1]) {
          channelId = directMatch[1];
        } else {
          const page = await fetchTextWithTimeout(url, 5000);
          if (page) {
            channelId = extractYouTubeChannelIdFromHtml(page.text);
          }
        }
        if (channelId) {
          const feed = await fetchTextWithTimeout(
            `https://www.youtube.com/feeds/videos.xml?channel_id=${channelId}`,
            5000,
          );
          if (feed) {
            const rssVideos = extractYouTubeRssVideos(feed.text, name, 20).filter(
              (v) => scoreVideoRelevanceForQuery({ ...v, channelName: '' }, rawQuery) > 0,
            );
            candidates.push(...rssVideos);
          }
        }
      }

      const searched = await fetchGeneralByQuery(`${name} ${rawQuery}`, 5);
      candidates.push(...searched);
      return candidates;
    };

    // Vorbilder-Vorrang bei Übungssuche (nur echte Treffer des Vorbilds werden priorisiert!)
    const creatorsToPrioritize: Array<{ name: string; url: string }> =
      mode === 'influencer' && creatorName
        ? [{ name: creatorName, url: creatorUrl }]
        : mode === 'exercise'
          ? preferredCreators
          : [];

    if (creatorsToPrioritize.length > 0) {
      const [creatorGroups, generalVideos] = await Promise.all([
        Promise.all(
          creatorsToPrioritize.map(async (c) => ({
            creatorName: c.name,
            videos: await fetchForSingleCreator(c.name, c.url),
          })),
        ),
        fetchGeneralByQuery(`${rawQuery} Ausführung Technik`, limit),
      ]);

      const merged = mergeVideosWithCreatorPriority(
        creatorGroups,
        generalVideos,
        rawQuery,
        limit,
      );

      res.statusCode = 200;
      res.end(
        JSON.stringify({
          videos: merged.videos,
          preferredHitCount: merged.preferredHitCount,
          providerHint:
            merged.preferredHitCount > 0
              ? `Vorbilder zuerst (${merged.preferredHitCount} echte Treffer)`
              : mode === 'influencer' && creatorName
                ? `Kein direktes Video bei ${creatorName} gefunden · Allgemeine YouTube-Treffer`
                : 'Kein Vorbild-Video zu dieser Übung · Allgemeine YouTube-Treffer',
        }),
      );
      return;
    }

    const searchQuery =
      mode === 'exercise' ? `${rawQuery} Ausführung Technik` : rawQuery;
    const generalOnly = await fetchGeneralByQuery(searchQuery, limit);

    res.statusCode = 200;
    res.end(
      JSON.stringify({
        videos: generalOnly.slice(0, limit),
        preferredHitCount: 0,
        providerHint: ytApiKey ? 'YouTube Data API v3' : 'YouTube-Suche (0 €)',
      }),
    );
  } catch (err) {
    res.statusCode = 502;
    res.end(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'YouTube-Suche fehlgeschlagen.',
        videos: [],
      }),
    );
  }
}

const basePath = process.env.VITE_BASE_PATH || '/';

export default defineConfig({
  base: basePath,
  plugins: [
    react(),
    tailwindcss(),
    linkPreviewDevPlugin(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: [
        'icon.svg',
        'icon-192.png',
        'icon-512.png',
        'icon-maskable-512.png',
        'apple-touch-icon.png',
      ],
      manifest: {
        id: basePath,
        name: 'TagesTakt – Gesundheitsorganisation',
        short_name: 'TagesTakt',
        description:
          'Persönliche Gesundheitsorganisation: wissenschaftliche Kalorienberechnung, RENPHO-Waage, Tagesablauf, Sport, Rezepte und Einkauf.',
        theme_color: '#0f766e',
        background_color: '#f8fafc',
        display: 'standalone',
        orientation: 'portrait',
        lang: 'de',
        start_url: basePath,
        scope: basePath,
        icons: [
          {
            src: 'icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: 'icon-maskable-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
          {
            src: 'icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any',
          },
        ],
      },
    }),
  ],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (id.includes('recharts') || id.includes('d3-')) return 'vendor-charts';
          if (id.includes('@supabase')) return 'vendor-supabase';
          if (id.includes('papaparse')) return 'vendor-csv';
          if (id.includes('lucide-react')) return 'vendor-icons';
          if (id.includes('react-dom') || id.includes('/react/') || id.includes('\\react\\')) {
            return 'vendor-react';
          }
        },
      },
    },
  },
  test: {
    environment: 'node',
    globals: true,
  },
});
