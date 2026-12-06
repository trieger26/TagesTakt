import { useState } from 'react';
import { Award, Check, Compass, Flame, Lock, Palette, Pencil, Sparkles, Trophy } from 'lucide-react';
import { getThemeConfig, getThemeRankLabel } from '../lib/themes';
import type { FeatureVisibilitySettings } from '../types/featureSettings';
import type {
  AchievementItem,
  AchievementTier,
  CoachMessage,
  MotivationLink,
  MotivationThemeId,
  NewMotivationLink,
  PhotoPose,
  ProgressPhoto,
} from '../types/motivation';
import { CoachBanner } from './CoachBanner';
import { ProgressPhotosPanel } from './ProgressPhotosPanel';
import { MotivationLinksPanel } from './MotivationLinksPanel';
import { ThemePicker } from './ThemePicker';

interface MotivationSectionProps {
  themeId: MotivationThemeId;
  activityStreak: number;
  personalWhy: string | null | undefined;
  achievements: AchievementItem[];
  coachMessages: CoachMessage[];
  photos: ProgressPhoto[];
  links: MotivationLink[];
  latestWeightKg: number;
  latestBodyFatPct: number | null;
  onChangeTheme: (themeId: MotivationThemeId) => void;
  onSavePersonalWhy: (why: string) => Promise<void>;
  onUploadPhoto: (
    file: File,
    meta: {
      takenAt: string;
      pose: PhotoPose;
      weightKg: number | null;
      bodyFatPct: number | null;
      notes: string | null;
    },
  ) => Promise<void>;
  onDeletePhoto: (photo: ProgressPhoto) => Promise<void>;
  onAddLink: (link: NewMotivationLink, imageFile?: File | null) => Promise<void>;
  onUpdateLink: (
    existing: MotivationLink,
    patch: Partial<NewMotivationLink>,
    imageFile?: File | null,
  ) => Promise<void>;
  onShuffleLinkImage: (link: MotivationLink) => Promise<{ ok: boolean; message?: string }>;
  onTogglePinLink: (id: string, isPinned: boolean) => Promise<void>;
  onDeleteLink: (link: MotivationLink) => Promise<void>;
  featureSettings?: FeatureVisibilitySettings;
  onOpenFeatureSettings?: () => void;
}

const TIER_BADGE_STYLES: Record<AchievementTier, { badge: string; border: string }> = {
  bronze: {
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    border: 'border-amber-200/80 dark:border-amber-900/50',
  },
  silver: {
    badge: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
    border: 'border-slate-300 dark:border-slate-700',
  },
  gold: {
    badge: 'bg-yellow-100 text-yellow-900 dark:bg-yellow-950/70 dark:text-yellow-300',
    border: 'border-yellow-300 dark:border-yellow-800/70',
  },
  platinum: {
    badge: 'bg-cyan-100 text-cyan-900 dark:bg-cyan-950/70 dark:text-cyan-200',
    border: 'border-cyan-300 dark:border-cyan-800/70',
  },
};

export function MotivationSection({
  themeId,
  activityStreak,
  personalWhy,
  achievements,
  coachMessages,
  photos,
  links,
  latestWeightKg,
  latestBodyFatPct,
  onChangeTheme,
  onSavePersonalWhy,
  onUploadPhoto,
  onDeletePhoto,
  onAddLink,
  onUpdateLink,
  onShuffleLinkImage,
  onTogglePinLink,
  onDeleteLink,
  featureSettings,
  onOpenFeatureSettings,
}: MotivationSectionProps) {
  const showThemes = featureSettings?.motivation_themes ?? true;
  const showCoach = featureSettings?.overview_coach ?? true;
  const showWhy = featureSettings?.motivation_why ?? true;
  const showAchievements = featureSettings?.motivation_achievements ?? true;
  const showPhotos = featureSettings?.motivation_photos ?? true;
  const showLinks = featureSettings?.motivation_links ?? true;
  const anyVisible =
    showThemes || showCoach || showWhy || showAchievements || showPhotos || showLinks;
  const [achievementFilter, setAchievementFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [editingWhy, setEditingWhy] = useState(false);
  const [whyDraft, setWhyDraft] = useState(personalWhy ?? '');
  const [savingWhy, setSavingWhy] = useState(false);
  const [showThemeChooser, setShowThemeChooser] = useState(false);

  const cfg = getThemeConfig(themeId);
  const unlockedCount = achievements.filter((a) => a.unlocked).length;
  const rankLabel = getThemeRankLabel(themeId, unlockedCount, achievements.length);

  async function handleSaveWhy() {
    setSavingWhy(true);
    try {
      await onSavePersonalWhy(whyDraft.trim());
      setEditingWhy(false);
    } finally {
      setSavingWhy(false);
    }
  }

  const visibleAchievements = achievements.filter((a) => {
    if (achievementFilter === 'unlocked') return a.unlocked;
    if (achievementFilter === 'locked') return !a.unlocked;
    return true;
  });

  const pinnedLinks = links.filter((l) => l.is_pinned);
  const spotlightLinks = pinnedLinks.length > 0 ? pinnedLinks : links.slice(0, 3);

  return (
    <div className="space-y-6">
      {!anyVisible && (
        <section className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            Alle Elemente im Motivations-Bereich sind aktuell ausgeblendet.
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Du kannst im Profil jederzeit einzelne Module wie Fortschrittsfotos, Vorbilder oder
            Achievements wieder anhaken.
          </p>
          {onOpenFeatureSettings && (
            <button
              type="button"
              onClick={onOpenFeatureSettings}
              className="mt-4 rounded-xl bg-teal-600 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-700"
            >
              Bereiche im Profil anpassen
            </button>
          )}
        </section>
      )}

      {/* Aktive Motivations-Welt & Schnellwechsel */}
      {showThemes && (
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${cfg.brandIconBg}`}>
              <Palette className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold">
                  Aktive Motivations-Welt: {cfg.name}
                </h2>
                {showAchievements && (
                  <>
                    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cfg.tabBadgeClass}`}>
                      {rankLabel}
                    </span>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cfg.streakBadgeClass}`}>
                      <Flame className="h-3 w-3" />
                      {activityStreak} {activityStreak === 1 ? 'Tag' : 'Tage'} {cfg.streakLabel}
                    </span>
                  </>
                )}
              </div>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {cfg.inspiration} · {cfg.tagline}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowThemeChooser((prev) => !prev)}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
          >
            {showThemeChooser ? 'Auswahl schließen' : 'Welt wechseln'}
          </button>
        </div>

        {showThemeChooser && (
          <div className="mt-4 border-t border-slate-100 pt-4 dark:border-slate-800">
            <ThemePicker value={themeId} onChange={onChangeTheme} variant="cards" />
          </div>
        )}
      </section>
      )}

      {/* Theme-Coach-Ansage */}
      {showCoach && (
      <CoachBanner
        themeId={themeId}
        messages={coachMessages}
        unlockedCount={unlockedCount}
        totalAchievements={achievements.length}
        spotlightLinks={showLinks ? spotlightLinks : []}
        showAchievements={showAchievements}
        onShuffleIdolImage={onShuffleLinkImage}
      />
      )}

      {/* Persönliches "Warum" */}
      {showWhy && (
      <section className={`rounded-3xl border bg-white p-5 shadow-xs dark:bg-slate-900 ${cfg.whyCardBorder}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${cfg.tabBadgeClass}`}>
              <Compass className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold">Mein persönliches „Warum“</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Dein Anker für zähe Tage – dein Coach erinnert dich bei Bedarf daran
              </p>
            </div>
          </div>

          {!editingWhy && (
            <button
              type="button"
              onClick={() => {
                setWhyDraft(personalWhy ?? '');
                setEditingWhy(true);
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{personalWhy?.trim() ? 'Bearbeiten' : 'Eintragen'}</span>
            </button>
          )}
        </div>

        {editingWhy ? (
          <div className="mt-3 space-y-2.5">
            <textarea
              rows={2}
              value={whyDraft}
              onChange={(e) => setWhyDraft(e.target.value)}
              placeholder="z. B. Ich möchte wieder fit, leicht und voller Energie durch den Alltag gehen..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-teal-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingWhy(false)}
                className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Abbrechen
              </button>
              <button
                type="button"
                disabled={savingWhy}
                onClick={() => void handleSaveWhy()}
                className={`inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-semibold disabled:opacity-50 ${cfg.primaryButtonBg}`}
              >
                <Check className="h-3.5 w-3.5" />
                <span>{savingWhy ? 'Speichere...' : 'Speichern'}</span>
              </button>
            </div>
          </div>
        ) : personalWhy?.trim() ? (
          <p className={`mt-3 rounded-2xl px-4 py-3 text-sm italic ${cfg.whyQuoteBg}`}>
            „{personalWhy.trim()}“
          </p>
        ) : (
          <p className="mt-3 text-xs text-slate-400">
            Noch kein Warum eingetragen – tippe rechts auf „Eintragen“ und schalte direkt dein
            Anker-Achievement frei!
          </p>
        )}
      </section>
      )}

      {/* Achievement-Vitrine */}
      {showAchievements && (
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className={`flex h-10 w-10 items-center justify-center rounded-2xl ${cfg.tabBadgeClass}`}>
              <Trophy className="h-5 w-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold">{cfg.achievementSectionTitle}</h2>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${cfg.tabBadgeClass}`}>
                  {rankLabel} · {unlockedCount}/{achievements.length}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {cfg.achievementSectionSubtitle}
              </p>
            </div>
          </div>

          <div className="inline-flex rounded-xl bg-slate-100 p-1 text-xs font-medium dark:bg-slate-800">
            {[
              { id: 'all' as const, label: 'Alle' },
              { id: 'unlocked' as const, label: `Freigeschaltet (${unlockedCount})` },
              { id: 'locked' as const, label: `Offen (${achievements.length - unlockedCount})` },
            ].map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setAchievementFilter(opt.id)}
                className={`rounded-lg px-2.5 py-1 transition ${
                  achievementFilter === opt.id
                    ? 'bg-white text-slate-900 shadow-2xs dark:bg-slate-700 dark:text-white'
                    : 'text-slate-500 hover:text-slate-700 dark:text-slate-400'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {visibleAchievements.map((item) => {
            const tierStyle = TIER_BADGE_STYLES[item.tier];
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 transition ${
                  item.unlocked
                    ? `${tierStyle.border} bg-gradient-to-br ${cfg.unlockedCardBg}`
                    : 'border-slate-200 bg-slate-50/70 opacity-85 dark:border-slate-800 dark:bg-slate-800/30'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2.5">
                    <div
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        item.unlocked
                          ? cfg.tabBadgeClass
                          : 'bg-slate-200 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {item.unlocked ? (
                        <Award className="h-5 w-5" />
                      ) : (
                        <Lock className="h-4 w-4" />
                      )}
                    </div>
                    <div>
                      <h3 className="text-sm font-bold">{item.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400">{item.subtitle}</p>
                    </div>
                  </div>

                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${tierStyle.badge}`}
                  >
                    {cfg.tierLabels[item.tier]}
                  </span>
                </div>

                {item.unlocked ? (
                  <div className="mt-3 space-y-2">
                    <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                      <Sparkles className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
                      {item.announcement}
                    </p>
                    <p className={`rounded-xl px-3 py-2 text-xs ${cfg.whyQuoteBg}`}>
                      <strong>{cfg.rewardLabel}:</strong> {item.reward}
                    </p>
                  </div>
                ) : (
                  <div className="mt-3">
                    <div className="mb-1 flex justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span>Fortschritt</span>
                      <span className="font-semibold">{item.progressLabel}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className={`h-full rounded-full transition-all ${cfg.progressBarClass}`}
                        style={{ width: `${item.progressPct}%` }}
                      />
                    </div>
                    <p className="mt-2 text-[11px] italic text-slate-400">{cfg.lockedHint}</p>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
      )}

      {/* Privater Fortschrittsfoto-Tresor */}
      {showPhotos && (
        <ProgressPhotosPanel
          photos={photos}
          latestWeightKg={latestWeightKg}
          latestBodyFatPct={latestBodyFatPct}
          onUpload={onUploadPhoto}
          onDelete={onDeletePhoto}
        />
      )}

      {/* Vorbilder- & Influencer-Board */}
      {showLinks && (
        <MotivationLinksPanel
          links={links}
          onAdd={onAddLink}
          onUpdate={onUpdateLink}
          onShuffleImage={onShuffleLinkImage}
          onTogglePin={onTogglePinLink}
          onDelete={onDeleteLink}
        />
      )}
    </div>
  );
}
