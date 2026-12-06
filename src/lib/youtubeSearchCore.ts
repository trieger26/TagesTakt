import type { YouTubeSearchVideo } from '../types/training';

function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/**
 * Extrahiert Videos inkl. Titel aus einem öffentlichen YouTube-Kanal-RSS-Feed.
 */
export function extractYouTubeRssVideos(
  xml: string,
  fallbackChannelName = 'YouTube',
  limit = 15,
): YouTubeSearchVideo[] {
  const results: YouTubeSearchVideo[] = [];
  const entryRegex = /<entry>([\s\S]*?)<\/entry>/gi;
  let match: RegExpExecArray | null;

  while ((match = entryRegex.exec(xml)) !== null && results.length < limit) {
    const block = match[1];
    const idMatch = block.match(/<yt:videoId>([a-zA-Z0-9_-]{6,20})<\/yt:videoId>/i);
    const titleMatch = block.match(/<title>([\s\S]*?)<\/title>/i);
    const authorMatch = block.match(/<author>[\s\S]*?<name>([\s\S]*?)<\/name>[\s\S]*?<\/author>/i);

    const videoId = idMatch?.[1]?.trim();
    const title = titleMatch?.[1] ? decodeXmlEntities(titleMatch[1].trim()) : '';
    const channelName = authorMatch?.[1]
      ? decodeXmlEntities(authorMatch[1].trim())
      : fallbackChannelName;

    if (!videoId || !title) continue;
    results.push({
      videoId,
      title,
      channelName,
      durationLabel: null,
      thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      url: `https://www.youtube.com/watch?v=${videoId}`,
      source: 'rss',
    });
  }

  return results;
}

function collectVideoRenderers(node: unknown, limit: number): YouTubeSearchVideo[] {
  const results: YouTubeSearchVideo[] = [];
  const seen = new Set<string>();

  const visit = (current: unknown) => {
    if (!current || typeof current !== 'object' || results.length >= limit) return;
    if (Array.isArray(current)) {
      for (const item of current) {
        if (results.length >= limit) break;
        visit(item);
      }
      return;
    }

    const obj = current as Record<string, unknown>;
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

        const lengthObj = vr.lengthText as
          | { simpleText?: string; runs?: Array<{ text?: string }> }
          | undefined;
        const durationLabel =
          lengthObj?.simpleText?.trim() ||
          lengthObj?.runs?.map((r) => r.text ?? '').join('').trim() ||
          null;

        if (title) {
          seen.add(videoId);
          results.push({
            videoId,
            title,
            channelName,
            durationLabel,
            thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            url: `https://www.youtube.com/watch?v=${videoId}`,
            source: 'youtube_search',
          });
        }
      }
      return;
    }

    // Auch YouTube Shorts (reelItemRenderer / shortsLockupViewModel) erkennen
    if (obj.reelItemRenderer && typeof obj.reelItemRenderer === 'object') {
      const rr = obj.reelItemRenderer as Record<string, unknown>;
      const videoId = typeof rr.videoId === 'string' ? rr.videoId.trim() : '';
      const headline = rr.headline as { simpleText?: string } | undefined;
      const title = headline?.simpleText?.trim() || '';
      if (videoId && title && !seen.has(videoId)) {
        seen.add(videoId);
        results.push({
          videoId,
          title,
          channelName: 'YouTube Shorts',
          durationLabel: 'Short',
          thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
          url: `https://www.youtube.com/shorts/${videoId}`,
          source: 'youtube_search',
        });
      }
      return;
    }

    for (const value of Object.values(obj)) {
      if (results.length >= limit) break;
      if (value && typeof value === 'object') {
        visit(value);
      }
    }
  };

  visit(node);
  return results;
}

/**
 * Extrahiert Videos direkt aus der JSON-Antwort von YouTubes Web-Such-API (youtubei/v1/search).
 * Funktioniert zuverlässig auch in Deutschland/EU ohne Cookie-Consent-Seite (0 €).
 */
export function extractYouTubeSearchVideosFromInnerTubeJson(
  payload: unknown,
  limit = 8,
): YouTubeSearchVideo[] {
  return collectVideoRenderers(payload, limit);
}

/**
 * Durchsucht ytInitialData aus einer öffentlichen YouTube-Suchseite (/results?search_query=...)
 * nach Video-Ergebnissen – 100 % kostenlos ohne API-Key.
 */
export function extractYouTubeSearchVideosFromHtml(
  html: string,
  limit = 8,
): YouTubeSearchVideo[] {
  const jsonStartMarkers = ['var ytInitialData = ', 'window["ytInitialData"] = ', 'ytInitialData = '];
  let parsedData: unknown = null;

  for (const marker of jsonStartMarkers) {
    const idx = html.indexOf(marker);
    if (idx === -1) continue;
    const rest = html.slice(idx + marker.length);
    const endIdx = rest.indexOf(';</script>');
    if (endIdx === -1) continue;
    const rawJson = rest.slice(0, endIdx).trim();
    try {
      parsedData = JSON.parse(rawJson);
      break;
    } catch {
      // Weiter
    }
  }

  if (!parsedData) return [];
  return collectVideoRenderers(parsedData, limit);
}

/**
 * Bewertet wie gut ein Video-Titel zur gesuchten Übung passt (für Influencer-Feed-Filterung).
 */
export function scoreVideoRelevanceForQuery(video: YouTubeSearchVideo, query: string): number {
  const haystack = `${video.title} ${video.channelName}`
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss');
  const words = query
    .toLowerCase()
    .replace(/ä/g, 'ae')
    .replace(/ö/g, 'oe')
    .replace(/ü/g, 'ue')
    .replace(/ß/g, 'ss')
    .replace(/[()/,.-]+/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3);
  if (words.length === 0) return 0;

  let hits = 0;
  for (const w of words) {
    const stem = w.length > 5 ? w.slice(0, -1) : w;
    if (haystack.includes(w) || haystack.includes(stem)) hits += 1;
  }
  return hits / words.length;
}

function normalizeCreatorName(name: string): string {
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

/**
 * Prüft ehrlich, ob ein YouTube-Treffer tatsächlich vom gewünschten Vorbild/Influencer stammt
 * (und nicht nur zufällig ein fremder Kanal bei einer Suchanfrage war).
 */
export function doesVideoMatchCreator(video: YouTubeSearchVideo, creatorName: string): boolean {
  const normCreator = normalizeCreatorName(creatorName);
  const normChannel = normalizeCreatorName(video.channelName);
  if (!normCreator || !normChannel) return false;

  const compactCreator = normCreator.replace(/\s+/g, '');
  const compactChannel = normChannel.replace(/\s+/g, '');
  if (
    compactChannel.includes(compactCreator) ||
    (compactChannel.length >= 4 && compactCreator.includes(compactChannel))
  ) {
    return true;
  }

  const creatorWords = normCreator.split(' ').filter((w) => w.length >= 3);
  if (creatorWords.length === 0) return false;
  const matchedWords = creatorWords.filter((w) => normChannel.includes(w));
  return matchedWords.length === creatorWords.length;
}

/**
 * Filtert und priorisiert echte Vorbild-Videos streng vor allgemeinen YouTube-Videos:
 * Ein Video wird nur dann als Vorbild-Treffer priorisiert, wenn es wirklich vom Kanal
 * des Vorbilds stammt UND inhaltlich zur gesuchten Übung passt.
 */
export function mergeVideosWithCreatorPriority(
  creatorCandidates: Array<{ creatorName: string; videos: YouTubeSearchVideo[] }>,
  generalVideos: YouTubeSearchVideo[],
  exerciseQuery: string,
  limit = 6,
): { videos: YouTubeSearchVideo[]; preferredHitCount: number } {
  const result: YouTubeSearchVideo[] = [];
  const seen = new Set<string>();

  // 1. Zuerst NUR verifizierte Treffer der gespeicherten Vorbilder
  for (const group of creatorCandidates) {
    const genuine = group.videos
      .filter((v) => {
        if (!v.videoId || seen.has(v.videoId)) return false;
        if (!doesVideoMatchCreator(v, group.creatorName)) return false;
        const relevance = scoreVideoRelevanceForQuery(
          { ...v, channelName: '' }, // Relevanz streng am Video-Titel prüfen!
          exerciseQuery,
        );
        return relevance > 0;
      })
      .sort(
        (a, b) =>
          scoreVideoRelevanceForQuery({ ...b, channelName: '' }, exerciseQuery) -
          scoreVideoRelevanceForQuery({ ...a, channelName: '' }, exerciseQuery),
      );

    for (const v of genuine.slice(0, 2)) {
      if (result.length >= limit) break;
      seen.add(v.videoId);
      result.push({
        ...v,
        isPreferredCreator: true,
        matchedCreatorName: group.creatorName,
      });
    }
  }

  const preferredHitCount = result.length;

  // 2. Danach allgemeine YouTube-Ausführungsvideos als Fallback/Ergänzung
  for (const v of generalVideos) {
    if (result.length >= limit) break;
    if (!v.videoId || seen.has(v.videoId)) continue;
    seen.add(v.videoId);
    result.push({
      ...v,
      isPreferredCreator: false,
    });
  }

  return { videos: result, preferredHitCount };
}
