import type { AchievementTier, MotivationThemeId } from '../types/motivation';
import { resolvePublicAssetUrl } from './assetUrl';

export interface ThemeStyleConfig {
  id: MotivationThemeId;
  name: string;
  inspiration: string;
  shortLabel: string;
  tagline: string;
  artworkUrl: string;
  swatchClass: string;
  // Seiten-Atmosphäre & Header
  pageBgClass: string;
  headerBorderClass: string;
  // Farben (vollständige statische Tailwind-Klassen für Light & Dark Mode)
  brandIconBg: string;
  primaryButtonBg: string;
  heroCardGradient: string;
  heroSubtleText: string;
  coachCardClass: string;
  coachOverlayGradient: string;
  coachBadgeClass: string;
  whyCardBorder: string;
  whyQuoteBg: string;
  tabOverviewActive: string;
  tabScheduleActive: string;
  tabTrainingActive: string;
  tabNutritionActive: string;
  tabMotivationActive: string;
  tabBadgeClass: string;
  progressBarClass: string;
  streakBadgeClass: string;
  toastBorderClass: string;
  toastBgClass: string;
  toastAccentText: string;
  toastRewardBox: string;
  unlockedCardBg: string;
  // Terminologie
  achievementPopupLabel: string;
  achievementSectionTitle: string;
  achievementSectionSubtitle: string;
  rewardLabel: string;
  lockedHint: string;
  streakLabel: string;
  checkinTitle: string;
  checkinSubtitle: string;
  scheduleTabLabel: string;
  trainingTabLabel: string;
  nutritionTabLabel: string;
  routinesTitle: string;
  routinesSubtitle: string;
  routineStreakLabel: string;
  motivationTabLabel: string;
  nextImpulseLabel: string;
  tierLabels: Record<AchievementTier, string>;
  ranks: string[];
}

export const MOTIVATION_THEMES: Record<MotivationThemeId, ThemeStyleConfig> = {
  dungeon_ai: {
    id: 'dungeon_ai',
    name: 'Dungeon-AI',
    inspiration: 'Dungeon Crawler Carl-Stil',
    shortLabel: 'Dungeon-AI',
    tagline: 'Neckische System-Ansagen, Beutetruhen & augenzwinkernder Humor',
    artworkUrl: resolvePublicAssetUrl('/themes/dungeon_ai.jpg'),
    swatchClass: 'bg-amber-500',
    pageBgClass:
      'bg-gradient-to-b from-amber-50/90 via-stone-50 to-orange-50/40 dark:from-stone-950 dark:via-slate-950 dark:to-amber-950/25',
    headerBorderClass: 'border-amber-200/80 dark:border-amber-900/40',
    brandIconBg: 'bg-amber-600 text-white',
    primaryButtonBg: 'bg-amber-600 hover:bg-amber-700 text-white',
    heroCardGradient: 'from-amber-600 via-orange-600 to-stone-800',
    heroSubtleText: 'text-amber-100',
    coachCardClass: 'border-amber-400/50 dark:border-amber-700/60',
    coachOverlayGradient:
      'bg-gradient-to-r from-stone-950/95 via-stone-900/80 to-stone-900/20',
    coachBadgeClass: 'bg-amber-400/20 text-amber-200 border border-amber-400/40',
    whyCardBorder: 'border-amber-200/80 dark:border-amber-900/50',
    whyQuoteBg: 'bg-amber-50/80 text-amber-950 dark:bg-amber-950/30 dark:text-amber-100',
    tabOverviewActive: 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-400',
    tabScheduleActive: 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-400',
    tabTrainingActive: 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-400',
    tabNutritionActive: 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-400',
    tabMotivationActive: 'bg-white text-amber-700 shadow-xs dark:bg-slate-900 dark:text-amber-400',
    tabBadgeClass: 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300',
    progressBarClass: 'bg-amber-500',
    streakBadgeClass: 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200',
    toastBorderClass: 'border-amber-400',
    toastBgClass: 'bg-slate-900',
    toastAccentText: 'text-amber-300',
    toastRewardBox: 'border-amber-400/30 bg-amber-400/10 text-amber-200',
    unlockedCardBg: 'from-white to-amber-50/60 dark:from-slate-900 dark:to-amber-950/25',
    achievementPopupLabel: 'NEUES ACHIEVEMENT!',
    achievementSectionTitle: 'System-Achievements',
    achievementSectionSubtitle:
      'Leicht neckisch, maximal ehrlich – jeder echte Schritt öffnet eine neue Beutetruhe',
    rewardLabel: 'Belohnung',
    lockedHint: 'System-Ansage wird beim Freischalten enthüllt...',
    streakLabel: 'Überlebens-Streak',
    checkinTitle: 'Tägliche Status-Prüfung (freiwillig)',
    checkinSubtitle: 'Hilft dem System, Wasser-Trolle und Müdigkeit richtig einzustufen',
    scheduleTabLabel: 'Tagesplan',
    trainingTabLabel: 'Trainings-Arena',
    nutritionTabLabel: 'Proviant & Küche',
    routinesTitle: 'Tages-Rituale & Überlebens-Drills',
    routinesSubtitle: 'Bleiben sauber in TagesTakt – jede abgehakte Routine stärkt deinen Streak',
    routineStreakLabel: 'Ritual-Serie',
    motivationTabLabel: 'Motivation & Beute',
    nextImpulseLabel: 'Nächste Durchsage',
    tierLabels: {
      bronze: 'Bronze-Box',
      silver: 'Silber-Box',
      gold: 'Gold-Box',
      platinum: 'Platin-Box',
    },
    ranks: [
      'Ebene 1 · Frischling',
      'Ebene 2 · Überlebender',
      'Ebene 3 · Taktiker',
      'Ebene 4 · Routinier',
      'Ebene 5 · Veteran',
      'Ebene 6 · Boss-Schreck',
      'Ebene 7 · Dungeon-Legende',
    ],
  },

  solo_leveling: {
    id: 'solo_leveling',
    name: 'System-Hunter',
    inspiration: 'Solo Leveling-Stil',
    shortLabel: 'Hunter [SYS]',
    tagline: '[SYSTEM]-Fenster, Hunter-Ränge (E → S) & Daily Quests',
    artworkUrl: resolvePublicAssetUrl('/themes/solo_leveling.jpg'),
    swatchClass: 'bg-indigo-600',
    pageBgClass:
      'bg-gradient-to-b from-indigo-50/90 via-slate-50 to-sky-50/60 dark:from-slate-950 dark:via-indigo-950/35 dark:to-slate-950',
    headerBorderClass: 'border-indigo-200/80 dark:border-indigo-900/50',
    brandIconBg: 'bg-indigo-600 text-white',
    primaryButtonBg: 'bg-indigo-600 hover:bg-indigo-700 text-white',
    heroCardGradient: 'from-indigo-700 via-blue-800 to-violet-900',
    heroSubtleText: 'text-sky-100',
    coachCardClass: 'border-sky-400/50 dark:border-sky-500/40',
    coachOverlayGradient:
      'bg-gradient-to-r from-slate-950/95 via-indigo-950/80 to-indigo-950/15',
    coachBadgeClass: 'bg-sky-400/20 text-sky-200 border border-sky-400/45',
    whyCardBorder: 'border-indigo-200/90 dark:border-indigo-900/60',
    whyQuoteBg: 'bg-indigo-50/70 text-indigo-950 dark:bg-indigo-950/40 dark:text-indigo-100',
    tabOverviewActive: 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-sky-400',
    tabScheduleActive: 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-sky-400',
    tabTrainingActive: 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-sky-400',
    tabNutritionActive: 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-sky-400',
    tabMotivationActive: 'bg-white text-indigo-700 shadow-xs dark:bg-slate-900 dark:text-sky-400',
    tabBadgeClass: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-950/80 dark:text-sky-300',
    progressBarClass: 'bg-indigo-500',
    streakBadgeClass: 'bg-indigo-100 text-indigo-900 dark:bg-indigo-950/80 dark:text-sky-200',
    toastBorderClass: 'border-sky-400',
    toastBgClass: 'bg-slate-950',
    toastAccentText: 'text-sky-300',
    toastRewardBox: 'border-sky-400/35 bg-sky-400/10 text-sky-200',
    unlockedCardBg: 'from-white to-indigo-50/60 dark:from-slate-900 dark:to-indigo-950/35',
    achievementPopupLabel: '[SYSTEM · QUEST ABGESCHLOSSEN]',
    achievementSectionTitle: 'Hunter-Quests & Status-Erfolge',
    achievementSectionSubtitle:
      'Steige vom E-Rang bis zum S-Rang auf – jede echte Handlung erhöht deine Statuswerte',
    rewardLabel: 'System-Bonus',
    lockedHint: '[SYSTEM] Bedingung noch nicht erfüllt...',
    streakLabel: 'Daily-Quest-Streak',
    checkinTitle: '[DAILY QUEST] Basis-Status (freiwillig)',
    checkinSubtitle: 'Hydration, Regeneration & mentale Stärke sichern dein nächstes Level-Up',
    scheduleTabLabel: 'Tages-Quests',
    trainingTabLabel: 'Kraft & Training',
    nutritionTabLabel: 'Essen & Vorräte',
    routinesTitle: '[DAILY QUESTS] Morgen- & Tagesroutinen',
    routinesSubtitle: 'Nur in TagesTakt – jede abgeschlossene Quest steigert deine Disziplin-Serie',
    routineStreakLabel: 'Quest-Serie',
    motivationTabLabel: 'Status & Quests',
    nextImpulseLabel: 'Nächste Meldung',
    tierLabels: {
      bronze: 'E/D-Rang Quest',
      silver: 'C/B-Rang Quest',
      gold: 'A-Rang Quest',
      platinum: 'S-Rang Quest',
    },
    ranks: [
      'E-Rang Hunter',
      'D-Rang Hunter',
      'C-Rang Hunter',
      'B-Rang Hunter',
      'A-Rang Hunter',
      'S-Rang Hunter',
      'Schattenmonarch',
    ],
  },

  demon_slayer: {
    id: 'demon_slayer',
    name: 'Klinge & Fokus',
    inspiration: 'Demon Slayer-Stil',
    shortLabel: 'Klinge & Fokus',
    tagline: 'Ruhige Disziplin, Atem-Fokus & Corps-Ränge bis Hashira',
    artworkUrl: resolvePublicAssetUrl('/themes/demon_slayer.jpg'),
    swatchClass: 'bg-emerald-700',
    pageBgClass:
      'bg-gradient-to-b from-emerald-50/85 via-slate-50 to-rose-50/45 dark:from-slate-950 dark:via-emerald-950/25 dark:to-rose-950/20',
    headerBorderClass: 'border-emerald-200/80 dark:border-emerald-900/40',
    brandIconBg: 'bg-emerald-700 text-white',
    primaryButtonBg: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    heroCardGradient: 'from-emerald-700 via-teal-800 to-rose-900',
    heroSubtleText: 'text-emerald-100',
    coachCardClass: 'border-emerald-400/50 dark:border-emerald-700/50',
    coachOverlayGradient:
      'bg-gradient-to-r from-slate-950/95 via-emerald-950/80 to-emerald-950/15',
    coachBadgeClass: 'bg-rose-400/20 text-rose-200 border border-rose-400/40',
    whyCardBorder: 'border-emerald-200/80 dark:border-emerald-900/50',
    whyQuoteBg: 'bg-emerald-50/70 text-emerald-950 dark:bg-emerald-950/30 dark:text-emerald-100',
    tabOverviewActive: 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400',
    tabScheduleActive: 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400',
    tabTrainingActive: 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400',
    tabNutritionActive: 'bg-white text-emerald-700 shadow-xs dark:bg-slate-900 dark:text-emerald-400',
    tabMotivationActive: 'bg-white text-rose-700 shadow-xs dark:bg-slate-900 dark:text-rose-400',
    tabBadgeClass: 'bg-rose-100 text-rose-800 dark:bg-rose-950/70 dark:text-rose-300',
    progressBarClass: 'bg-emerald-600',
    streakBadgeClass: 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950/70 dark:text-emerald-200',
    toastBorderClass: 'border-rose-400',
    toastBgClass: 'bg-slate-900',
    toastAccentText: 'text-rose-300',
    toastRewardBox: 'border-emerald-400/35 bg-emerald-400/10 text-emerald-200',
    unlockedCardBg: 'from-white to-emerald-50/50 dark:from-slate-900 dark:to-emerald-950/25',
    achievementPopupLabel: 'CORPS-PRÜFUNG BESTANDEN',
    achievementSectionTitle: 'Corps-Chronik & Prüfungen',
    achievementSectionSubtitle:
      'Stille Beständigkeit schmiedet die stärkste Klinge – Schritt für Schritt bis zum Hashira-Rang',
    rewardLabel: 'Meister-Lohn',
    lockedHint: 'Diese Form wird durch beständige Übung gemeistert...',
    streakLabel: 'Atem-Disziplin',
    checkinTitle: 'Tages-Fokus & Regeneration (freiwillig)',
    checkinSubtitle: 'Ruhe, Wasser und klarer Geist halten deine Technik im Gleichgewicht',
    scheduleTabLabel: 'Tages-Takt',
    trainingTabLabel: 'Dojo & Training',
    nutritionTabLabel: 'Küche & Einkauf',
    routinesTitle: 'Tägliche Atem- & Körperübungen',
    routinesSubtitle: 'Stille Beständigkeit nur in TagesTakt – halte deinen Google-Kalender frei',
    routineStreakLabel: 'Übungs-Serie',
    motivationTabLabel: 'Fokus & Chronik',
    nextImpulseLabel: 'Nächster Gedanke',
    tierLabels: {
      bronze: '1. Form · Siegel',
      silver: 'Silber-Siegel',
      gold: 'Gold-Siegel',
      platinum: 'Hashira-Siegel',
    },
    ranks: [
      'Mizunoto (Anwärter)',
      'Mizunoe',
      'Kanoto',
      'Hinoto',
      'Tsuchinoe',
      'Kinoe',
      'Hashira · Säule',
    ],
  },

  the_division: {
    id: 'the_division',
    name: 'Taktik-Agent',
    inspiration: 'The Division-Stil',
    shortLabel: 'SHD-Agent',
    tagline: 'SHD-Orange, ISAC-Vitalmeldungen, Direktiven & Einsatz-Streak',
    artworkUrl: resolvePublicAssetUrl('/themes/the_division.jpg'),
    swatchClass: 'bg-orange-500',
    pageBgClass:
      'bg-gradient-to-b from-slate-100 via-zinc-50 to-orange-50/50 dark:from-zinc-950 dark:via-slate-950 dark:to-orange-950/25',
    headerBorderClass: 'border-orange-200/80 dark:border-orange-900/45',
    brandIconBg: 'bg-orange-600 text-white',
    primaryButtonBg: 'bg-orange-600 hover:bg-orange-700 text-white',
    heroCardGradient: 'from-slate-800 via-zinc-900 to-orange-700',
    heroSubtleText: 'text-orange-100',
    coachCardClass: 'border-orange-400/55 dark:border-orange-600/50',
    coachOverlayGradient:
      'bg-gradient-to-r from-zinc-950/95 via-slate-900/80 to-slate-900/15',
    coachBadgeClass: 'bg-orange-500/20 text-orange-200 border border-orange-400/45',
    whyCardBorder: 'border-orange-200/80 dark:border-orange-900/50',
    whyQuoteBg: 'bg-orange-50/70 text-orange-950 dark:bg-orange-950/30 dark:text-orange-100',
    tabOverviewActive: 'bg-white text-orange-700 shadow-xs dark:bg-slate-900 dark:text-orange-400',
    tabScheduleActive: 'bg-white text-orange-700 shadow-xs dark:bg-slate-900 dark:text-orange-400',
    tabTrainingActive: 'bg-white text-orange-700 shadow-xs dark:bg-slate-900 dark:text-orange-400',
    tabNutritionActive: 'bg-white text-orange-700 shadow-xs dark:bg-slate-900 dark:text-orange-400',
    tabMotivationActive: 'bg-white text-orange-700 shadow-xs dark:bg-slate-900 dark:text-orange-400',
    tabBadgeClass: 'bg-orange-100 text-orange-800 dark:bg-orange-950/80 dark:text-orange-300',
    progressBarClass: 'bg-orange-500',
    streakBadgeClass: 'bg-orange-100 text-orange-900 dark:bg-orange-950/80 dark:text-orange-200',
    toastBorderClass: 'border-orange-500',
    toastBgClass: 'bg-slate-950',
    toastAccentText: 'text-orange-400',
    toastRewardBox: 'border-orange-500/35 bg-orange-500/10 text-orange-200',
    unlockedCardBg: 'from-white to-orange-50/50 dark:from-slate-900 dark:to-orange-950/25',
    achievementPopupLabel: 'ISAC // SHD-FREIGABE',
    achievementSectionTitle: 'SHD-Direktiven & Belobigungen',
    achievementSectionSubtitle:
      'Agent-Telemetrie aktiv – erfülle Einsatz-Meilensteine für höhere Sicherheitsfreigaben',
    rewardLabel: 'SHD-Zuteilung',
    lockedHint: 'ISAC // Freigabebedingung ausstehend...',
    streakLabel: 'Einsatz-Streak',
    checkinTitle: 'ISAC Vital-Check (freiwillig)',
    checkinSubtitle: 'Hydration, Schlaf & Einsatzbereitschaft für präzise Tages-Einschätzung',
    scheduleTabLabel: 'Einsatzplan',
    trainingTabLabel: 'Training & Drill',
    nutritionTabLabel: 'Versorgung & Einkauf',
    routinesTitle: 'Tägliche SHD-Protokolle',
    routinesSubtitle: 'Interne TagesTakt-Checkliste – hält deinen Handy-Kalender übersichtlich',
    routineStreakLabel: 'Protokoll-Streak',
    motivationTabLabel: 'SHD & Motivation',
    nextImpulseLabel: 'Nächste ISAC-Info',
    tierLabels: {
      bronze: 'Standard-Cache',
      silver: 'Feld-Cache',
      gold: 'Spezial-Cache',
      platinum: 'Exotic-Cache',
    },
    ranks: [
      'SHD-Rekrut',
      'Agent · Stufe 1',
      'Feld-Agent',
      'Taktik-Agent',
      'Elite-Agent',
      'Sektor-Lead',
      'SHD-Commander',
    ],
  },

  calm_science: {
    id: 'calm_science',
    name: 'Klar & Ruhig',
    inspiration: 'Klassisch-Wissenschaftlich',
    shortLabel: 'Klar & Ruhig',
    tagline: 'Ruhige Farben, sachlicher Fokus & klare Meilensteine ohne Gamification',
    artworkUrl: resolvePublicAssetUrl('/themes/calm_science.jpg'),
    swatchClass: 'bg-teal-600',
    pageBgClass:
      'bg-gradient-to-b from-teal-50/70 via-slate-50 to-emerald-50/35 dark:from-slate-950 dark:via-slate-950 dark:to-teal-950/25',
    headerBorderClass: 'border-teal-200/70 dark:border-slate-800',
    brandIconBg: 'bg-teal-600 text-white',
    primaryButtonBg: 'bg-teal-600 hover:bg-teal-700 text-white',
    heroCardGradient: 'from-teal-600 to-emerald-700',
    heroSubtleText: 'text-teal-100',
    coachCardClass: 'border-teal-300/60 dark:border-teal-800/60',
    coachOverlayGradient:
      'bg-gradient-to-r from-teal-950/90 via-teal-900/75 to-teal-900/20',
    coachBadgeClass: 'bg-teal-300/20 text-teal-100 border border-teal-300/40',
    whyCardBorder: 'border-teal-200/80 dark:border-teal-900/50',
    whyQuoteBg: 'bg-teal-50/70 text-teal-950 dark:bg-teal-950/30 dark:text-teal-100',
    tabOverviewActive: 'bg-white text-teal-700 shadow-xs dark:bg-slate-900 dark:text-teal-400',
    tabScheduleActive: 'bg-white text-teal-700 shadow-xs dark:bg-slate-900 dark:text-teal-400',
    tabTrainingActive: 'bg-white text-teal-700 shadow-xs dark:bg-slate-900 dark:text-teal-400',
    tabNutritionActive: 'bg-white text-teal-700 shadow-xs dark:bg-slate-900 dark:text-teal-400',
    tabMotivationActive: 'bg-white text-teal-700 shadow-xs dark:bg-slate-900 dark:text-teal-400',
    tabBadgeClass: 'bg-teal-100 text-teal-800 dark:bg-teal-950/70 dark:text-teal-300',
    progressBarClass: 'bg-teal-500',
    streakBadgeClass: 'bg-teal-100 text-teal-900 dark:bg-teal-950/70 dark:text-teal-200',
    toastBorderClass: 'border-teal-400',
    toastBgClass: 'bg-slate-900',
    toastAccentText: 'text-teal-300',
    toastRewardBox: 'border-teal-400/30 bg-teal-400/10 text-teal-200',
    unlockedCardBg: 'from-white to-teal-50/50 dark:from-slate-900 dark:to-teal-950/25',
    achievementPopupLabel: 'MEILENSTEIN ERREICHT',
    achievementSectionTitle: 'Deine Meilensteine',
    achievementSectionSubtitle:
      'Übersichtliche Etappen deines Fortschritts – ruhig, sachlich und ermutigend',
    rewardLabel: 'Effekt',
    lockedHint: 'Wird automatisch freigeschaltet, sobald das Ziel erreicht ist.',
    streakLabel: 'Aktivitäts-Serie',
    checkinTitle: '2-Sekunden-Check-in (heute · freiwillig)',
    checkinSubtitle: 'Hilft dir, Hunger, Energie und Wasserschwankungen einzuordnen',
    scheduleTabLabel: 'Tagesplan',
    trainingTabLabel: 'Training',
    nutritionTabLabel: 'Essen & Einkauf',
    routinesTitle: 'Morgen- & Tagesroutinen',
    routinesSubtitle: 'Abhakbare Gewohnheiten nur in TagesTakt – dein Kalender bleibt aufgeräumt',
    routineStreakLabel: 'Routine-Serie',
    motivationTabLabel: 'Motivation & Fortschritt',
    nextImpulseLabel: 'Nächster Impuls',
    tierLabels: {
      bronze: 'Basis',
      silver: 'Fortschritt',
      gold: 'Meilenstein',
      platinum: 'Top-Ziel',
    },
    ranks: [
      'Startphase',
      'Routine-Aufbau',
      'Stabil im Takt',
      'Konstant unterwegs',
      'Starkes Momentum',
      'Nachhaltig im Zielkurs',
      'Gesundheits-Profi',
    ],
  },
};

export const THEME_LIST: ThemeStyleConfig[] = [
  MOTIVATION_THEMES.dungeon_ai,
  MOTIVATION_THEMES.solo_leveling,
  MOTIVATION_THEMES.demon_slayer,
  MOTIVATION_THEMES.the_division,
  MOTIVATION_THEMES.calm_science,
];

export function getThemeConfig(themeId?: MotivationThemeId | null): ThemeStyleConfig {
  if (themeId && themeId in MOTIVATION_THEMES) {
    return MOTIVATION_THEMES[themeId];
  }
  return MOTIVATION_THEMES.dungeon_ai;
}

export function getThemeRankLabel(
  themeId: MotivationThemeId,
  unlockedCount: number,
  totalCount: number,
): string {
  const cfg = getThemeConfig(themeId);
  if (totalCount <= 0 || cfg.ranks.length === 0) return cfg.ranks[0] ?? 'Stufe 1';
  const ratio = unlockedCount / totalCount;
  const idx = Math.min(cfg.ranks.length - 1, Math.floor(ratio * cfg.ranks.length));
  return cfg.ranks[idx];
}
