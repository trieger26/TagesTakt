// =============================================================================
// Supabase Edge Function: youtube-search (Phase 4 – 100 % kostenlos / 0 €)
// Durchsucht YouTube nach Übungs-Ausführungsvideos (inkl. Influencer-Kanälen)
// und Songs für Trainings-Playlists – ganz ohne kostenpflichtige APIs.
// Optional kann ein kostenloser YOUTUBE_API_KEY als Secret hinterlegt werden.
// =============================================================================

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const BROWSER_HEADERS = {
  'User-Agent':
    'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept-Language': 'de-DE,de;q=0.9,en-US;q=0.8,en;q=0.7',
};

interface VideoResult {
  videoId: string;
  title: string;
  channelName: string;
  durationLabel: string | null;
  thumbnailUrl: string;
  url: string;
  source: 'rss' | 'youtube_search' | 'api';
  isPreferredCreator?: boolean;
  matchedCreatorName?: string;
}

function normalizeCreator(name: string): string {
  return name
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/^@/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function matchesCreator(video: VideoResult, creatorName: string): boolean {
  const c = normalizeCreator(creatorName);
  const ch = normalizeCreator(video.channelName);
  if (!c || !ch) return false;
  const cc = c.replace(/\s+/g, '');
  const cch = ch.replace(/\s+/g, '');
  if (cch.includes(cc) || (cch.length >= 4 && cc.includes(cch))) return true;
  const words = c.split(' ').filter((w) => w.length >= 3);
  return words.length > 0 && words.every((w) => ch.includes(w));
}

function matchesExerciseTitle(video: VideoResult, query: string): boolean {
  const title = normalizeCreator(video.title);
  const words = normalizeCreator(query)
    .split(' ')
    .filter((w) => w.length >= 3);
  return words.some((w) => title.includes(w) || (w.length > 5 && title.includes(w.slice(0, -1))));
}

function extractVideosFromHtml(html: string, limit = 8): VideoResult[] {
  const results: VideoResult[] = [];
  const seen = new Set<string>();
  const markers = ['var ytInitialData = ', 'window["ytInitialData"] = ', 'ytInitialData = '];
  let parsed: unknown = null;

  for (const marker of markers) {
    const idx = html.indexOf(marker);
    if (idx === -1) continue;
    const rest = html.slice(idx + marker.length);
    const endIdx = rest.indexOf(';</script>');
    if (endIdx === -1) continue;
    try {
      parsed = JSON.parse(rest.slice(0, endIdx).trim());
      break;
    } catch {
      // weiter
    }
  }

  const visit = (node: unknown) => {
    if (!node || typeof node !== 'object' || results.length >= limit) return;
    if (Array.isArray(node)) {
      for (const item of node) {
        if (results.length >= limit) break;
        visit(item);
      }
      return;
    }
    const obj = node as Record<string, unknown>;
    if (obj.videoRenderer && typeof obj.videoRenderer === 'object') {
      const vr = obj.videoRenderer as Record<string, unknown>;
      const videoId = typeof vr.videoId === 'string' ? vr.videoId.trim() : '';
      if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId) && !seen.has(videoId)) {
        const titleObj = vr.title as { runs?: Array<{ text?: string }>; simpleText?: string } | undefined;
        const title =
          titleObj?.runs?.map((r) => r.text ?? '').join('').trim() ||
          titleObj?.simpleText?.trim() ||
          '';
        const ownerObj = (vr.ownerText ?? vr.longBylineText) as
          | { runs?: Array<{ text?: string }>; simpleText?: string }
          | undefined;
        const channelName =
          ownerObj?.runs?.map((r) => r.text ?? '').join('').trim() ||
          ownerObj?.simpleText?.trim() ||
          'YouTube';
        const lenObj = vr.lengthText as { simpleText?: string } | undefined;
        if (title) {
          seen.add(videoId);
          results.push({
            videoId,
            title,
            channelName,
            durationLabel: lenObj?.simpleText?.trim() ?? null,
            thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            source: 'youtube_search',
          });
        }
      }
      return;
    }
    for (const v of Object.values(obj)) {
      if (results.length >= limit) break;
      if (v && typeof v === 'object') visit(v);
    }
  };

  if (parsed) visit(parsed);
  return results;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const body = (await req.json()) as {
      query?: string;
      mode?: 'exercise' | 'music' | 'influencer';
      creatorName?: string;
      preferredCreators?: Array<{ name?: string; url?: string }>;
      limit?: number;
    };

    const rawQuery = String(body.query ?? '').trim();
    const creatorName = String(body.creatorName ?? '').trim();
    const preferredCreators = Array.isArray(body.preferredCreators)
      ? body.preferredCreators
          .map((c) => String(c?.name ?? '').trim())
          .filter(Boolean)
          .slice(0, 4)
      : [];
    const limit = Math.min(12, Math.max(1, Number(body.limit ?? 8)));
    if (!rawQuery) {
      return new Response(
        JSON.stringify({ videos: [], providerHint: 'Leere Anfrage', preferredHitCount: 0 }),
        {
          status: 200,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
        },
      );
    }

    const searchByText = async (q: string, maxItems: number): Promise<VideoResult[]> => {
      const apiKey = Deno.env.get('YOUTUBE_API_KEY')?.trim();
      if (apiKey) {
        const apiRes = await fetch(
          `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=${maxItems}&q=${encodeURIComponent(q)}&key=${encodeURIComponent(apiKey)}`,
        );
        if (apiRes.ok) {
          const json = (await apiRes.json()) as {
            items?: Array<{
              id?: { videoId?: string };
              snippet?: { title?: string; channelTitle?: string };
            }>;
          };
          return (json.items ?? [])
            .filter((i) => i.id?.videoId && i.snippet?.title)
            .map((i) => ({
              videoId: i.id!.videoId!,
              title: i.snippet!.title!,
              channelName: i.snippet!.channelTitle ?? 'YouTube',
              durationLabel: null,
              thumbnailUrl: `https://i.ytimg.com/vi/${i.id!.videoId!}/hqdefault.jpg`,
              url: `https://www.youtube.com/watch?v=${i.id!.videoId!}`,
              source: 'api' as const,
            }));
        }
      }

      let found: VideoResult[] = [];
      const innerRes = await fetch('https://www.youtube.com/youtubei/v1/search?prettyPrint=false', {
        method: 'POST',
        headers: {
          ...BROWSER_HEADERS,
          'Content-Type': 'application/json',
          Origin: 'https://www.youtube.com',
          Referer: 'https://www.youtube.com/',
          Cookie: 'SOCS=CAESHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmRlIAEaBgiAo_CmBg',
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
          query: q,
        }),
      });
      if (innerRes.ok) {
        const innerJson = await innerRes.json();
        found = extractVideosFromHtml(`var ytInitialData = ${JSON.stringify(innerJson)};</script>`, maxItems);
      }
      if (found.length === 0) {
        const res = await fetch(
          `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}&hl=de&gl=DE`,
          {
            headers: {
              ...BROWSER_HEADERS,
              Cookie: 'SOCS=CAESHAgBEhJnd3NfMjAyMzA4MTAtMF9SQzIaAmRlIAEaBgiAo_CmBg',
            },
          },
        );
        const html = res.ok ? await res.text() : '';
        found = extractVideosFromHtml(html, maxItems);
      }
      return found;
    };

    const creatorsToCheck =
      body.mode === 'influencer' && creatorName
        ? [creatorName]
        : body.mode === 'exercise'
          ? preferredCreators
          : [];

    if (creatorsToCheck.length > 0) {
      const [creatorLists, generalVideos] = await Promise.all([
        Promise.all(
          creatorsToCheck.map(async (cName) => ({
            creatorName: cName,
            videos: await searchByText(`${cName} ${rawQuery}`, 5),
          })),
        ),
        searchByText(`${rawQuery} Ausführung Technik`, limit),
      ]);

      const merged: VideoResult[] = [];
      const seen = new Set<string>();
      for (const group of creatorLists) {
        const verified = group.videos.filter(
          (v) =>
            !seen.has(v.videoId) &&
            matchesCreator(v, group.creatorName) &&
            matchesExerciseTitle(v, rawQuery),
        );
        for (const v of verified.slice(0, 2)) {
          if (merged.length >= limit) break;
          seen.add(v.videoId);
          merged.push({ ...v, isPreferredCreator: true, matchedCreatorName: group.creatorName });
        }
      }
      const preferredHitCount = merged.length;
      for (const v of generalVideos) {
        if (merged.length >= limit) break;
        if (seen.has(v.videoId)) continue;
        seen.add(v.videoId);
        merged.push({ ...v, isPreferredCreator: false });
      }

      return new Response(
        JSON.stringify({
          videos: merged,
          preferredHitCount,
          providerHint:
            preferredHitCount > 0
              ? `Vorbilder zuerst (${preferredHitCount} echte Treffer)`
              : 'Kein Vorbild-Video zu dieser Übung · Allgemeine YouTube-Treffer',
        }),
        {
          status: 200,
          headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
        },
      );
    }

    const queryText = body.mode === 'exercise' ? `${rawQuery} Ausführung Technik` : rawQuery;
    const videos = await searchByText(queryText, limit);

    return new Response(
      JSON.stringify({ videos, preferredHitCount: 0, providerHint: 'YouTube-Suche (0 €)' }),
      {
        status: 200,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
      },
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error: err instanceof Error ? err.message : 'YouTube-Suche fehlgeschlagen',
        videos: [],
      }),
      {
        status: 500,
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json; charset=utf-8' },
      },
    );
  }
});
