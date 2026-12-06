import { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  Music2,
  Pause,
  Play,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { WorkoutPlaylist, WorkoutPlaylistTrack } from '../types/training';

interface YouTubePlayerLike {
  loadVideoById: (videoId: string) => void;
  cueVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (volume: number) => void;
  getPlayerState: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          height?: string | number;
          width?: string | number;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: { data: number }) => void;
          };
        },
      ) => YouTubePlayerLike;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

let ytApiPromise: Promise<void> | null = null;

function loadYouTubeIframeApi(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      resolve();
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

interface YouTubeMusicPlayerBarProps {
  playlists: WorkoutPlaylist[];
  activePlaylistId: string | null;
  onSelectPlaylist: (playlistId: string) => void;
  externalMusicUrl?: string | null;
  /** Wenn true (z. B. beim Sprach-Zählen), wird die Musik automatisch leise gedreht (Auto-Ducking). */
  isVoiceActive?: boolean;
  onUpdateTrackVolume?: (playlist: WorkoutPlaylist, trackId: string, volumePct: number) => void;
  onUpdateMasterVolume?: (playlist: WorkoutPlaylist, masterVolume: number) => void;
  compact?: boolean;
}

export function YouTubeMusicPlayerBar({
  playlists,
  activePlaylistId,
  onSelectPlaylist,
  externalMusicUrl,
  isVoiceActive = false,
  onUpdateTrackVolume,
  onUpdateMasterVolume,
  compact = false,
}: YouTubeMusicPlayerBarProps) {
  const activePlaylist =
    playlists.find((p) => p.id === activePlaylistId) ?? playlists[0] ?? null;

  const [trackIndex, setTrackIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [muted, setMuted] = useState(false);
  const [playerActivated, setPlayerActivated] = useState(false);
  const [playerLoading, setPlayerLoading] = useState(false);
  const [playerReady, setPlayerReady] = useState(false);
  const [showVolumeBalance, setShowVolumeBalance] = useState(false);

  const hostRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YouTubePlayerLike | null>(null);
  const pendingAutoPlayRef = useRef(false);
  const effectiveVolumeRef = useRef(80);
  const tracksRef = useRef<WorkoutPlaylistTrack[]>([]);
  const shuffleRef = useRef(shuffle);
  const trackIndexRef = useRef(trackIndex);

  const tracks = activePlaylist?.tracks ?? [];
  tracksRef.current = tracks;
  shuffleRef.current = shuffle;

  const safeIndex = tracks.length > 0 ? Math.min(trackIndex, tracks.length - 1) : 0;
  trackIndexRef.current = safeIndex;
  const currentTrack = tracks[safeIndex] ?? null;

  const masterVol = activePlaylist?.master_volume ?? 80;
  const autoDuck = activePlaylist?.auto_duck_on_voice ?? true;
  const trackVol = currentTrack?.volumePct ?? 80;

  // Effektive Lautstärke: Master × Song-Balance (und automatisches Leiserdrehen bei Spracheingabe)
  const effectiveVolume = muted
    ? 0
    : isVoiceActive && autoDuck
      ? Math.min(14, Math.round((masterVol * trackVol) / 100))
      : Math.round((masterVol * trackVol) / 100);
  effectiveVolumeRef.current = effectiveVolume;

  // Wenn Playlist wechselt, Index zurücksetzen
  useEffect(() => {
    setTrackIndex(0);
  }, [activePlaylist?.id]);

  // YouTube IFrame Player erst bei echtem Bedarf (Play-Klick) initialisieren -> spart RAM & Akku!
  useEffect(() => {
    if (!playerActivated || !currentTrack || !hostRef.current) return;
    let cancelled = false;
    setPlayerLoading(true);

    loadYouTubeIframeApi().then(() => {
      if (cancelled || !hostRef.current || !window.YT?.Player) return;

      if (!playerRef.current) {
        const container = document.createElement('div');
        hostRef.current.innerHTML = '';
        hostRef.current.appendChild(container);

        playerRef.current = new window.YT.Player(container, {
          height: '1',
          width: '1',
          videoId: currentTrack.youtubeVideoId,
          playerVars: {
            playsinline: 1,
            rel: 0,
            controls: 0,
          },
          events: {
            onReady: () => {
              if (cancelled) return;
              setPlayerReady(true);
              setPlayerLoading(false);
              playerRef.current?.setVolume(effectiveVolumeRef.current);
              if (pendingAutoPlayRef.current) {
                pendingAutoPlayRef.current = false;
                playerRef.current?.playVideo();
                setIsPlaying(true);
              }
            },
            onStateChange: (event) => {
              if (cancelled) return;
              if (event.data === 1) {
                setIsPlaying(true);
              } else if (event.data === 2) {
                setIsPlaying(false);
              } else if (event.data === 0) {
                // Song beendet -> automatisch nächster Song
                const list = tracksRef.current;
                if (list.length <= 1) {
                  setIsPlaying(false);
                  return;
                }
                const nextIdx = shuffleRef.current
                  ? Math.floor(Math.random() * list.length)
                  : (trackIndexRef.current + 1) % list.length;
                setTrackIndex(nextIdx);
                const nextTrack = list[nextIdx];
                if (nextTrack) {
                  playerRef.current?.loadVideoById(nextTrack.youtubeVideoId);
                }
              }
            },
          },
        });
      } else {
        setPlayerLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [playerActivated, currentTrack?.youtubeVideoId]);

  // Aufräumen beim Unmount
  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore
      }
      playerRef.current = null;
    };
  }, []);

  // Lautstärke live nachführen (inkl. Song-Balance & Auto-Ducking beim Sprechen!)
  useEffect(() => {
    if (!playerReady || !playerRef.current) return;
    try {
      playerRef.current.setVolume(effectiveVolume);
    } catch {
      // ignore
    }
  }, [effectiveVolume, playerReady]);

  function loadAndPlayIndex(nextIndex: number) {
    if (tracks.length === 0) return;
    const bounded = ((nextIndex % tracks.length) + tracks.length) % tracks.length;
    setTrackIndex(bounded);
    const nextTrack = tracks[bounded];
    if (!playerActivated) {
      pendingAutoPlayRef.current = true;
      setPlayerActivated(true);
      return;
    }
    if (nextTrack && playerRef.current && playerReady) {
      playerRef.current.loadVideoById(nextTrack.youtubeVideoId);
      setIsPlaying(true);
    } else if (nextTrack) {
      pendingAutoPlayRef.current = true;
    }
  }

  function handleTogglePlay() {
    if (tracks.length === 0) return;
    if (!playerActivated) {
      pendingAutoPlayRef.current = true;
      setPlayerActivated(true);
      return;
    }
    if (!playerRef.current || !playerReady) {
      pendingAutoPlayRef.current = true;
      return;
    }
    if (isPlaying) {
      playerRef.current.pauseVideo();
      setIsPlaying(false);
    } else {
      playerRef.current.playVideo();
      setIsPlaying(true);
    }
  }

  function handleNext() {
    if (tracks.length <= 1) return;
    if (shuffle) {
      let next = Math.floor(Math.random() * tracks.length);
      if (next === safeIndex) next = (safeIndex + 1) % tracks.length;
      loadAndPlayIndex(next);
    } else {
      loadAndPlayIndex(safeIndex + 1);
    }
  }

  function handlePrev() {
    if (tracks.length <= 1) return;
    loadAndPlayIndex(safeIndex - 1);
  }

  const resolvedExternalUrl = externalMusicUrl || activePlaylist?.external_url || null;

  if (!activePlaylist && !resolvedExternalUrl) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50/80 px-4 py-3 text-xs text-slate-500 dark:border-slate-700 dark:bg-slate-800/40 dark:text-slate-400">
        <span className="inline-flex items-center gap-2">
          <Music2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          Noch keine Trainings-Playlist angelegt. Erstelle eine im Tab „Playlist“!
        </span>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900/95">
      {/* Unsichtbarer offizieller YouTube IFrame-Host */}
      <div
        ref={hostRef}
        className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px opacity-0"
        aria-hidden="true"
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        {/* Track-Info & Playlist-Wahl */}
        <div className="flex min-w-0 flex-1 items-center gap-3">
          {currentTrack?.thumbnailUrl ? (
            <img
              src={currentTrack.thumbnailUrl}
              alt={currentTrack.title}
              loading="lazy"
              decoding="async"
              className="h-11 w-11 shrink-0 rounded-xl object-cover shadow-xs"
            />
          ) : (
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
              <Music2 className="h-5 w-5" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              {playlists.length > 1 && activePlaylist ? (
                <select
                  value={activePlaylist.id}
                  onChange={(e) => onSelectPlaylist(e.target.value)}
                  className="max-w-[170px] truncate rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                  aria-label="Trainings-Playlist wählen"
                >
                  {playlists.map((pl) => (
                    <option key={pl.id} value={pl.id}>
                      {pl.name} ({pl.tracks.length})
                    </option>
                  ))}
                </select>
              ) : (
                <span className="text-[11px] font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
                  {activePlaylist?.name ?? 'Trainingsmusik'}
                </span>
              )}

              {isVoiceActive && autoDuck && (
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                  Leiser (Mikro aktiv)
                </span>
              )}
            </div>

            {currentTrack ? (
              <p className="truncate text-xs font-semibold text-slate-900 sm:text-sm dark:text-white">
                {currentTrack.title}
                <span className="ml-1.5 font-normal text-slate-500 dark:text-slate-400">
                  · {currentTrack.artist}
                </span>
              </p>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Keine YouTube-Songs in dieser Playlist
              </p>
            )}
          </div>
        </div>

        {/* Steuerung */}
        <div className="flex items-center gap-1.5">
          {tracks.length > 0 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                disabled={tracks.length <= 1}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Vorheriger Song"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={handleTogglePlay}
                disabled={playerLoading}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-xs hover:bg-emerald-700 disabled:opacity-60"
                title={isPlaying ? 'Pause' : 'Abspielen'}
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={handleNext}
                disabled={tracks.length <= 1}
                className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                title="Nächster Song"
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShuffle((prev) => !prev)}
                className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                  shuffle
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
                title="Zufallswiedergabe"
              >
                <Shuffle className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setShowVolumeBalance((prev) => !prev)}
                className={`inline-flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-medium transition ${
                  showVolumeBalance
                    ? 'border-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                    : 'border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
                title="Lautstärke & Song-Angleichung"
              >
                {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {!compact && <span>{effectiveVolume}%</span>}
              </button>
            </>
          )}

          {resolvedExternalUrl && (
            <a
              href={resolvedExternalUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Externe Spotify / YouTube Music Playlist öffnen"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Extern</span>
            </a>
          )}
        </div>
      </div>

      {/* Ausklappbare Lautstärke-Angleichung (Master + individueller Song-Pegel) */}
      {showVolumeBalance && activePlaylist && currentTrack && (
        <div className="mt-3 grid gap-3 border-t border-slate-100 pt-3 text-xs sm:grid-cols-2 dark:border-slate-800">
          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span>Gesamtlautstärke</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold">{masterVol}%</span>
                <button
                  type="button"
                  onClick={() => setMuted((m) => !m)}
                  className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] dark:bg-slate-800"
                >
                  {muted ? 'Ton an' : 'Stumm'}
                </button>
              </div>
            </div>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={masterVol}
              onChange={(e) => onUpdateMasterVolume?.(activePlaylist, Number(e.target.value))}
              className="w-full accent-emerald-600"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-slate-600 dark:text-slate-300">
              <span className="truncate pr-2">Song-Angleichung (dieser Track)</span>
              <span className="font-mono font-semibold">{trackVol}%</span>
            </div>
            <input
              type="range"
              min={20}
              max={100}
              step={5}
              value={trackVol}
              onChange={(e) =>
                onUpdateTrackVolume?.(activePlaylist, currentTrack.id, Number(e.target.value))
              }
              className="w-full accent-amber-500"
            />
          </div>
        </div>
      )}
    </div>
  );
}
