export interface LinkPreviewMetadata {
  title: string | null;
  creatorName: string | null;
  imageUrl: string | null;
  imageCandidates: string[];
  description: string | null;
  blockedByLoginWall?: boolean;
}

export function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number.parseInt(dec, 10)));
}

function extractMetaContent(html: string, attrName: string, attrValue: string): string | null {
  const escaped = attrValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern1 = new RegExp(
    `<meta[^>]*${attrName}\\s*=\\s*["']${escaped}["'][^>]*content\\s*=\\s*["']([^"']+)["'][^>]*>`,
    'i',
  );
  const pattern2 = new RegExp(
    `<meta[^>]*content\\s*=\\s*["']([^"']+)["'][^>]*${attrName}\\s*=\\s*["']${escaped}["'][^>]*>`,
    'i',
  );
  const match = html.match(pattern1) ?? html.match(pattern2);
  return match?.[1] ? decodeHtmlEntities(match[1].trim()) : null;
}

function extractTitleTag(html: string): string | null {
  const match = html.match(/<title[^>]*>([^<]+)<\/title>/i);
  return match?.[1] ? decodeHtmlEntities(match[1].trim()) : null;
}

export function isSafePublicHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    const host = parsed.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0' ||
      host === '::1' ||
      host.endsWith('.local') ||
      /^10\./.test(host) ||
      /^192\.168\./.test(host) ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isLikelyGoodImageUrl(url: string): boolean {
  if (!isSafePublicHttpUrl(url)) return false;
  const lower = url.toLowerCase();
  if (
    lower.endsWith('.svg') ||
    lower.endsWith('.ico') ||
    lower.includes('favicon') ||
    lower.includes('sprite') ||
    lower.includes('1x1') ||
    lower.includes('pixel') ||
    lower.includes('doubleclick') ||
    lower.includes('analytics')
  ) {
    return false;
  }
  return true;
}

export function extractYouTubeChannelIdFromHtml(html: string): string | null {
  const patterns = [
    /"channelId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /"externalId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /"browseId"\s*:\s*"(UC[a-zA-Z0-9_-]{22})"/,
    /youtube\.com\/channel\/(UC[a-zA-Z0-9_-]{22})/,
  ];
  for (const regex of patterns) {
    const match = html.match(regex);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function extractYouTubeVideoIdsFromXml(xml: string, limit = 18): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  const regex = /<yt:videoId>([a-zA-Z0-9_-]{11})<\/yt:videoId>/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(xml)) !== null && ids.length < limit) {
    const id = match[1];
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}

export function extractYouTubeVideoIdsFromHtml(html: string, limit = 15): string[] {
  const ids: string[] = [];
  const seen = new Set<string>();
  const regex = /"videoId"\s*:\s*"([a-zA-Z0-9_-]{11})"/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null && ids.length < limit) {
    const id = match[1];
    if (!seen.has(id)) {
      seen.add(id);
      ids.push(id);
    }
  }
  return ids;
}

export function extractImageCandidatesFromHtml(html: string, baseUrl: string, limit = 20): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>();

  const pushUrl = (raw: string | null | undefined) => {
    if (!raw || candidates.length >= limit) return;
    try {
      const resolved = new URL(decodeHtmlEntities(raw.trim()), baseUrl).toString();
      if (!seen.has(resolved) && isLikelyGoodImageUrl(resolved)) {
        seen.add(resolved);
        candidates.push(resolved);
      }
    } catch {
      // ignore invalid URLs
    }
  };

  // 1. Meta-Tags (höchste Qualität zuerst)
  pushUrl(extractMetaContent(html, 'property', 'og:image'));
  pushUrl(extractMetaContent(html, 'property', 'og:image:secure_url'));
  pushUrl(extractMetaContent(html, 'name', 'twitter:image'));
  pushUrl(extractMetaContent(html, 'name', 'twitter:image:src'));

  // 2. YouTube Video-Thumbnails direkt aus dem HTML (falls YouTube-Seite)
  if (baseUrl.toLowerCase().includes('youtube.com')) {
    for (const vid of extractYouTubeVideoIdsFromHtml(html, 15)) {
      pushUrl(`https://i.ytimg.com/vi/${vid}/hqdefault.jpg`);
    }
  }

  // 3. JSON-LD Bilder (z. B. Blogs, Profile, Artikel)
  const jsonLdRegex = /"image"\s*:\s*"(https?:\/\/[^"]+)"/gi;
  let jsonMatch: RegExpExecArray | null;
  while ((jsonMatch = jsonLdRegex.exec(html)) !== null && candidates.length < limit) {
    pushUrl(jsonMatch[1].replace(/\\u0026/g, '&').replace(/\\\//g, '/'));
  }

  // 4. Reguläre <img>-Tags (mit .jpg/.jpeg/.png/.webp oder bekannten CDNs)
  const imgRegex = /<img[^>]+src\s*=\s*["']([^"']+)["'][^>]*>/gi;
  let imgMatch: RegExpExecArray | null;
  while ((imgMatch = imgRegex.exec(html)) !== null && candidates.length < limit) {
    const src = imgMatch[1];
    if (
      /\.(jpe?g|png|webp)(\?|$)/i.test(src) ||
      src.includes('ytimg.com') ||
      src.includes('ggpht.com') ||
      src.includes('cdninstagram.com') ||
      src.includes('tiktokcdn')
    ) {
      pushUrl(src);
    }
  }

  return candidates;
}

export function extractOpenGraphFromHtml(html: string, baseUrl: string): LinkPreviewMetadata {
  const ogTitle =
    extractMetaContent(html, 'property', 'og:title') ??
    extractMetaContent(html, 'name', 'twitter:title') ??
    extractTitleTag(html);

  const ogDescription =
    extractMetaContent(html, 'property', 'og:description') ??
    extractMetaContent(html, 'name', 'description');

  const imageCandidates = extractImageCandidatesFromHtml(html, baseUrl, 20);
  const imageUrl = imageCandidates[0] ?? null;

  let cleanTitle = ogTitle ? ogTitle.replace(/\s*-\s*YouTube$/i, '').trim() : null;
  let creatorName: string | null = null;

  const igMatch = cleanTitle?.match(/^(.+?)\s*\((@[^)]+)\)/);
  if (igMatch) {
    cleanTitle = igMatch[1].trim();
    creatorName = igMatch[2].trim();
  }

  if (!creatorName) {
    try {
      const parsed = new URL(baseUrl);
      const handleMatch = parsed.pathname.match(/^\/(@[^/]+)/);
      if (handleMatch) {
        creatorName = handleMatch[1];
      }
    } catch {
      // ignore
    }
  }

  const lowerTitle = (cleanTitle ?? '').toLowerCase();
  const blockedByLoginWall =
    imageCandidates.length === 0 &&
    (lowerTitle === 'instagram' ||
      lowerTitle.includes('login • instagram') ||
      lowerTitle.includes('anmelden'));

  return {
    title: cleanTitle && !blockedByLoginWall ? cleanTitle : null,
    creatorName,
    imageUrl,
    imageCandidates,
    description: ogDescription,
    blockedByLoginWall,
  };
}

/**
 * Wählt zuverlässig ein anderes zufälliges Bild aus der Kandidatenliste (ohne das aktuelle Bild zu wiederholen).
 */
export function pickRandomOtherImage(
  candidates: string[],
  excludeUrls: Array<string | null | undefined>,
  randomFn: () => number = Math.random,
): string | null {
  const unique = Array.from(new Set(candidates.filter(Boolean)));
  if (unique.length === 0) return null;

  const excludeSet = new Set(excludeUrls.filter((u): u is string => Boolean(u)));
  const pool = unique.filter((u) => !excludeSet.has(u));
  const activePool = pool.length > 0 ? pool : unique;
  const idx = Math.floor(randomFn() * activePool.length);
  return activePool[idx] ?? activePool[0] ?? null;
}
