import { pickRandomOtherImage, type LinkPreviewMetadata } from './linkPreviewCore';
import { extractYouTubeThumbnail } from './motivation';

// Kleiner In-Memory-Cache für bereits geladene Bild-Kandidaten je URL (damit wiederholtes Shuffeln sofort reagiert!)
const candidatesCache = new Map<string, string[]>();
const lastShownByLinkId = new Map<string, string>();

export async function fetchLinkPreview(url: string): Promise<LinkPreviewMetadata> {
  try {
    const res = await fetch(`/api/link-preview?url=${encodeURIComponent(url)}`);
    if (res.ok) {
      const data = (await res.json()) as LinkPreviewMetadata;
      const list = Array.isArray(data.imageCandidates)
        ? data.imageCandidates
        : data.imageUrl
          ? [data.imageUrl]
          : [];
      if (list.length > 0) {
        candidatesCache.set(url, list);
      }
      return {
        ...data,
        imageCandidates: list,
      };
    }
  } catch {
    // Fallback unten
  }

  const ytThumb = extractYouTubeThumbnail(url);
  return {
    title: null,
    creatorName: null,
    imageUrl: ytThumb,
    imageCandidates: ytThumb ? [ytThumb] : [],
    description: null,
  };
}

/**
 * Lädt eine gefundene externe Bild-URL über den lokalen Proxy als File herunter,
 * damit wir sie beim Speichern dauerhaft in deinem privaten Supabase Storage ablegen können.
 */
export async function downloadPreviewImageAsFile(imageUrl: string): Promise<File | null> {
  try {
    const res = await fetch(`/api/image-proxy?url=${encodeURIComponent(imageUrl)}`);
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.type.startsWith('image/')) return null;
    return new File([blob], 'idol-preview.jpg', { type: blob.type });
  } catch {
    return null;
  }
}

/**
 * Holt für ein bestehendes Vorbild ein anderes zufälliges Bild von dessen Link
 * und lädt es direkt als File herunter, damit es dauerhaft gespeichert werden kann.
 */
export async function fetchRandomImageForLink(
  linkId: string,
  url: string,
  currentUrl?: string | null,
): Promise<{ file: File | null; imageUrl: string | null; totalCandidates: number }> {
  let candidates = candidatesCache.get(url);
  if (!candidates || candidates.length === 0) {
    const meta = await fetchLinkPreview(url);
    candidates = meta.imageCandidates;
  }

  if (!candidates || candidates.length === 0) {
    return { file: null, imageUrl: null, totalCandidates: 0 };
  }

  const previous = lastShownByLinkId.get(linkId);
  const picked = pickRandomOtherImage(candidates, [currentUrl, previous]);
  if (!picked) {
    return { file: null, imageUrl: null, totalCandidates: candidates.length };
  }

  lastShownByLinkId.set(linkId, picked);
  const file = await downloadPreviewImageAsFile(picked);
  return { file, imageUrl: picked, totalCandidates: candidates.length };
}
