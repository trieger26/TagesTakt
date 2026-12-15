import { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronRight,
  ExternalLink,
  Loader2,
  RefreshCw,
  Shuffle,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { PLATFORM_META } from '../lib/motivation';
import { getThemeConfig, getThemeRankLabel } from '../lib/themes';
import type { CoachMessage, MotivationLink, MotivationThemeId } from '../types/motivation';

interface CoachBannerProps {
  themeId: MotivationThemeId;
  messages: CoachMessage[];
  unlockedCount: number;
  totalAchievements: number;
  spotlightLinks: MotivationLink[];
  showAchievements?: boolean;
  compact?: boolean;
  onShuffleIdolImage?: (link: MotivationLink) => Promise<{ ok: boolean; message?: string }>;
  onOpenMotivationTab?: () => void;
}

export function CoachBanner({
  themeId,
  messages,
  unlockedCount,
  totalAchievements,
  spotlightLinks,
  showAchievements = true,
  compact = false,
  onShuffleIdolImage,
  onOpenMotivationTab,
}: CoachBannerProps) {
  const [msgIndex, setMsgIndex] = useState(0);
  const [idolIndex, setIdolIndex] = useState(() =>
    spotlightLinks.length > 1 ? Math.floor(Math.random() * spotlightLinks.length) : 0,
  );
  const [shuffling, setShuffling] = useState(false);
  const [shuffleNotice, setShuffleNotice] = useState<string | null>(null);

  const cfg = getThemeConfig(themeId);
  const rankLabel = getThemeRankLabel(themeId, unlockedCount, totalAchievements);

  useEffect(() => {
    if (spotlightLinks.length <= 1) return;
    let timer: number | null = null;
    const start = () => {
      if (timer != null || document.hidden) return;
      timer = window.setInterval(() => {
        setIdolIndex((prev) => (prev + 1) % spotlightLinks.length);
      }, 25000);
    };
    const stop = () => {
      if (timer != null) {
        window.clearInterval(timer);
        timer = null;
      }
    };
    const handleVisibility = () => {
      if (document.hidden) {
        stop();
      } else {
        start();
      }
    };
    start();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [spotlightLinks.length]);

  const current = messages[msgIndex % Math.max(1, messages.length)];
  const currentIdol =
    spotlightLinks.length > 0 ? spotlightLinks[idolIndex % spotlightLinks.length] : null;
  const idolImage = currentIdol?.resolvedThumbnailUrl || currentIdol?.thumbnail_url || null;

  if (!current) return null;

  if (compact) {
    return (
      <section className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-200/90 bg-white px-4 py-3.5 shadow-2xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex min-w-0 items-start gap-3">
          <div
            className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${cfg.tabBadgeClass}`}
          >
            <Sparkles className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                {current.tag}
              </span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {current.headline}
              </h3>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              {current.body}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 self-end sm:self-center">
          <button
            type="button"
            onClick={() => setMsgIndex((prev) => (prev + 1) % messages.length)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
            title={cfg.nextImpulseLabel}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Impuls</span>
          </button>
          {onOpenMotivationTab && showAchievements && (
            <button
              type="button"
              onClick={onOpenMotivationTab}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              title="Zum Motivations-Bereich"
            >
              <Trophy className="h-3.5 w-3.5 text-amber-500" />
              <span>
                {unlockedCount}/{totalAchievements}
              </span>
            </button>
          )}
        </div>
      </section>
    );
  }

  async function handleShuffle() {
    if (!currentIdol || !onShuffleIdolImage) return;
    setShuffling(true);
    setShuffleNotice(null);
    try {
      const res = await onShuffleIdolImage(currentIdol);
      if (!res.ok && res.message) {
        setShuffleNotice(res.message);
      }
    } finally {
      setShuffling(false);
    }
  }

  return (
    <section className="grid gap-4 lg:grid-cols-3">
      {/* Bildstarke Theme-Coach-Hero-Karte mit eigenem Welt-Artwork */}
      <div
        className={`relative flex min-h-[220px] flex-col justify-between overflow-hidden rounded-3xl border bg-slate-950 p-5 text-white shadow-md sm:p-6 ${cfg.coachCardClass} ${
          currentIdol ? 'lg:col-span-2' : 'lg:col-span-3'
        }`}
      >
        {/* Hintergrund-Artwork der gewählten Welt */}
        <img
          src={cfg.artworkUrl}
          alt={cfg.name}
          decoding="async"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95 transition-all duration-500"
        />
        {/* Lesbarkeits-Verlauf (links dunkel für klaren Text, rechts offen für die Figur!) */}
        <div className={`pointer-events-none absolute inset-0 ${cfg.coachOverlayGradient}`} />

        {/* Inhalt */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-sm ${cfg.coachBadgeClass}`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            {current.tag}
          </span>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenMotivationTab && showAchievements && (
              <button
                type="button"
                onClick={onOpenMotivationTab}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-slate-950/60 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-slate-900/80"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-300" />
                <span>
                  {rankLabel} ({unlockedCount}/{totalAchievements})
                </span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setMsgIndex((prev) => (prev + 1) % messages.length)}
              className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-slate-950/60 px-2.5 py-1.5 text-xs font-medium text-slate-100 backdrop-blur-sm transition hover:bg-slate-900/80"
              title={cfg.nextImpulseLabel}
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{cfg.nextImpulseLabel}</span>
            </button>
          </div>
        </div>

        <div className="relative z-10 mt-6 max-w-xl">
          <h3 className="text-lg font-extrabold tracking-tight text-white drop-shadow-xs sm:text-xl">
            {current.headline}
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-100/95 drop-shadow-xs">
            {current.body}
          </p>
        </div>
      </div>

      {/* Vorbild-Spotlight */}
      {currentIdol && (
        <div className="flex flex-col justify-between overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900">
          {idolImage && (
            <div className="relative h-56 w-full overflow-hidden bg-slate-900/5 dark:bg-slate-950">
              <img
                src={idolImage}
                alt=""
                aria-hidden="true"
                loading="lazy"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-xl"
              />
              <img
                src={idolImage}
                alt={currentIdol.title}
                loading="lazy"
                decoding="async"
                className="relative z-10 h-full w-full object-contain p-1.5"
              />
              <span className="absolute left-3 top-3 z-20 rounded-full bg-slate-900/75 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                Dein Vorbild
              </span>

              <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5">
                {currentIdol.url && onShuffleIdolImage && (
                  <button
                    type="button"
                    disabled={shuffling}
                    onClick={() => void handleShuffle()}
                    className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-purple-700 shadow-xs hover:bg-white disabled:opacity-60"
                    title="Anderes zufälliges Bild von diesem Profil holen"
                  >
                    {shuffling ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Shuffle className="h-3.5 w-3.5" />
                    )}
                    <span>Anderes Bild</span>
                  </button>
                )}

                {spotlightLinks.length > 1 && (
                  <button
                    type="button"
                    onClick={() => {
                      setShuffleNotice(null);
                      setIdolIndex((prev) => (prev + 1) % spotlightLinks.length);
                    }}
                    className="inline-flex items-center gap-0.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-800 shadow-xs hover:bg-white"
                    title="Nächstes Vorbild anzeigen"
                  >
                    <span>Weiter</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="flex flex-1 flex-col justify-between p-4">
            <div>
              {!idolImage && (
                <div className="mb-2 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-purple-600 dark:text-purple-400">
                    Dein Vorbild
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      PLATFORM_META[currentIdol.platform].badgeClass
                    }`}
                  >
                    {PLATFORM_META[currentIdol.platform].label}
                  </span>
                </div>
              )}

              <div className="flex items-center justify-between gap-2">
                <h4 className="line-clamp-1 text-sm font-bold">{currentIdol.title}</h4>
                {currentIdol.creator_name && (
                  <span className="shrink-0 text-xs text-slate-400">{currentIdol.creator_name}</span>
                )}
              </div>

              {currentIdol.why_it_motivates && (
                <p className="mt-1 line-clamp-2 text-xs italic text-slate-600 dark:text-slate-300">
                  „{currentIdol.why_it_motivates}“
                </p>
              )}
              {shuffleNotice && (
                <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1 text-[11px] text-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
                  {shuffleNotice}
                </p>
              )}
            </div>

            {currentIdol.url && (
              <a
                href={currentIdol.url}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-purple-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-purple-700"
              >
                <span>Profil / Video öffnen</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
