import { supabase } from './supabase';
import type { YouTubeSearchVideo } from '../types/training';

export interface PreferredCreatorInput {
  name: string;
  url?: string;
}

export interface YouTubeSearchRequest {
  query: string;
  mode?: 'exercise' | 'music' | 'influencer';
  creatorName?: string;
  creatorUrl?: string;
  preferredCreators?: PreferredCreatorInput[];
  limit?: number;
}

export interface YouTubeSearchResponse {
  videos: YouTubeSearchVideo[];
  providerHint: string;
  preferredHitCount?: number;
}

/**
 * Sucht kostenlos (0 €) nach YouTube-Videos für Übungs-Ausführungen (inkl. Vorbilder-Vorrang)
 * oder Trainings-Songs über den lokalen Vite-Proxy `/api/youtube-search` bzw. die
 * deployte Supabase Edge Function `youtube-search`.
 */
export async function searchYouTubeVideos(
  request: YouTubeSearchRequest,
): Promise<YouTubeSearchResponse> {
  const payload = {
    query: request.query.trim(),
    mode: request.mode ?? 'exercise',
    creatorName: request.creatorName?.trim() || undefined,
    creatorUrl: request.creatorUrl?.trim() || undefined,
    preferredCreators: request.preferredCreators
      ?.map((c) => ({ name: c.name.trim(), url: c.url?.trim() || undefined }))
      .filter((c) => Boolean(c.name))
      .slice(0, 4),
    limit: request.limit ?? 8,
  };

  if (!payload.query) {
    return { videos: [], providerHint: 'Leere Suchanfrage' };
  }

  // 1. Lokaler Vite-Proxy (/api/youtube-search – funktioniert in dev & preview)
  try {
    const res = await fetch('/api/youtube-search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const contentType = res.headers.get('content-type') ?? '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as Partial<YouTubeSearchResponse>;
      if (Array.isArray(data.videos)) {
        return {
          videos: data.videos,
          providerHint: data.providerHint ?? 'YouTube-Suche',
          preferredHitCount: data.preferredHitCount,
        };
      }
    }
  } catch {
    // Fallback auf Supabase Edge Function
  }

  // 2. Optional: Supabase Edge Function (für PWA-Deployment auf Vercel/Netlify)
  if (supabase) {
    try {
      const { data, error } = await supabase.functions.invoke('youtube-search', {
        body: payload,
      });
      if (
        !error &&
        data &&
        typeof data === 'object' &&
        Array.isArray((data as { videos?: unknown }).videos)
      ) {
        const typed = data as Partial<YouTubeSearchResponse>;
        return {
          videos: typed.videos ?? [],
          providerHint: typed.providerHint ?? 'YouTube-Suche (Cloud)',
          preferredHitCount: typed.preferredHitCount,
        };
      }
    } catch {
      // Fallback-Meldung unten
    }
  }

  throw new Error(
    'Die direkte In-App-YouTube-Suche ist noch nicht aktiv (falls TagesTakt lokal läuft, bitte einmal kurz den Dev-Server neu starten). Du kannst jederzeit über „Auf YouTube öffnen“ suchen und den Video-Link hier einfügen!',
  );
}
