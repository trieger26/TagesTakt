import type {
  BodyMeasurement,
  DailyCheckin,
  HealthProfile,
  NutritionSummary,
  WeightTrendPoint,
} from '../types/health';
import type {
  AchievementItem,
  CoachMessage,
  MotivationCategory,
  MotivationLink,
  MotivationPlatform,
  MotivationThemeId,
  PhotoPose,
  ProgressPhoto,
} from '../types/motivation';
import type { CalendarEvent, Routine, RoutineCompletion } from '../types/schedule';
import type { WorkoutSession } from '../types/training';
import { getThemeConfig } from './themes';

export const POSE_LABELS: Record<PhotoPose, string> = {
  front: 'Vorne',
  side: 'Seite',
  back: 'Rücken',
  other: 'Sonstige',
};

export const PLATFORM_META: Record<
  MotivationPlatform,
  { label: string; badgeClass: string }
> = {
  youtube: {
    label: 'YouTube',
    badgeClass: 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300',
  },
  instagram: {
    label: 'Instagram',
    badgeClass: 'bg-fuchsia-100 text-fuchsia-700 dark:bg-fuchsia-950/60 dark:text-fuchsia-300',
  },
  tiktok: {
    label: 'TikTok',
    badgeClass: 'bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-200',
  },
  website: {
    label: 'Website',
    badgeClass: 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300',
  },
  other: {
    label: 'Link',
    badgeClass: 'bg-teal-100 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300',
  },
};

export const CATEGORY_LABELS: Record<MotivationCategory, string> = {
  transformation: 'Transformation',
  workout: 'Training & Sport',
  nutrition: 'Essen & Rezepte',
  mindset: 'Mindset & Durchhalten',
};

export function detectPlatform(url: string): MotivationPlatform {
  const lower = url.toLowerCase();
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'instagram';
  if (lower.includes('tiktok.com')) return 'tiktok';
  if (lower.startsWith('http://') || lower.startsWith('https://')) return 'website';
  return 'other';
}

export function extractYouTubeThumbnail(url: string): string | null {
  try {
    const parsed = new URL(url);
    let videoId: string | null = null;
    if (parsed.hostname.includes('youtu.be')) {
      videoId = parsed.pathname.replace(/^\//, '').split('/')[0] || null;
    } else if (parsed.hostname.includes('youtube.com')) {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || null;
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || null;
      }
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`;
    }
  } catch {
    return null;
  }
  return null;
}

export function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function toDateKey(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/**
 * Berechnet die aktuelle ununterbrochene Aktivitäts-Serie in Tagen
 * (Waagen-Messung, Check-in, abgehakte Routine oder erledigter Sport).
 * Wenn heute noch kein Eintrag existiert, aber gestern einer da war, bleibt die Serie bis Tagesende erhalten.
 */
export function calculateActivityStreak(
  measurements: BodyMeasurement[],
  todayCheckin?: DailyCheckin | null,
  referenceDate: Date = new Date(),
  routineCompletions: RoutineCompletion[] = [],
  calendarEvents: CalendarEvent[] = [],
  workoutSessions: WorkoutSession[] = [],
): number {
  const activeDates = new Set<string>();
  for (const m of measurements) {
    activeDates.add(m.measured_at.slice(0, 10));
  }
  if (
    todayCheckin &&
    (todayCheckin.water_ml > 0 || todayCheckin.sleep_quality != null || todayCheckin.mood_level != null)
  ) {
    activeDates.add(todayCheckin.checkin_date);
  }
  for (const c of routineCompletions) {
    activeDates.add(c.completed_date.slice(0, 10));
  }
  for (const ev of calendarEvents) {
    if (ev.category === 'sport') {
      for (const d of ev.completed_dates) {
        activeDates.add(d.slice(0, 10));
      }
    }
  }
  for (const ws of workoutSessions) {
    activeDates.add(ws.session_date.slice(0, 10));
  }

  if (activeDates.size === 0) return 0;

  const cursor = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );

  // Wenn heute noch nicht aktiv, ab gestern prüfen
  if (!activeDates.has(toDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!activeDates.has(toDateKey(cursor))) {
      return 0;
    }
  }

  let streak = 0;
  while (activeDates.has(toDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

interface ThemeAchievementOverride {
  title?: string;
  announcement?: string;
  reward?: string;
}

const THEME_ACHIEVEMENT_OVERRIDES: Partial<
  Record<MotivationThemeId, Partial<Record<string, ThemeAchievementOverride>>>
> = {
  solo_leveling: {
    dungeon_entry: {
      title: 'Erwachen: Spieler registriert',
      announcement:
        '[SYSTEM] Du hast die Bedingungen erfüllt und bist als Spieler erwacht. Dein persönliches Status-Fenster ist ab sofort aktiv.',
      reward: 'Freischaltung: E-Rang Hunter-Status & tägliche Bedarfsberechnung.',
    },
    why_anchor: {
      title: 'Wille des Hunters',
      announcement:
        '[SYSTEM] Dein persönliches Ziel wurde im Kern verankert. Ein klares Warum verhindert, dass du im nächsten Dungeon-Gate einknickst.',
      reward: 'Passiver Skill: Mentale Standhaftigkeit +15.',
    },
    water_mage: {
      title: 'Daily Quest: Hydration erfüllt',
      announcement:
        '[SYSTEM] Tagesziel Wasser zu 100 % abgeschlossen. Erschöpfung und falscher Hunger werden spürbar reduziert.',
      reward: 'Regeneration +10 · Klarer Fokus.',
    },
    habit_starter: {
      title: 'Konstanz-Buff aktiv',
      announcement:
        '[SYSTEM] 3 Messungen registriert. Das System erkennt eine wachsende Disziplin – erste Erfahrungspunkte gutgeschrieben.',
      reward: 'Status-Wachstum: Routine +5.',
    },
    trend_master: {
      title: 'Scharfer Blick (7-Tage-Trend)',
      announcement:
        '[SYSTEM] 7 Tage Daten erfasst. Du durchschaust kurzfristige Schwankungen und erkennst deinen wahren Fortschritt.',
      reward: 'Passive Fähigkeit: Immun gegen Waagen-Fehlalarme.',
    },
    renpho_alchemist: {
      title: 'Volle Körper-Analyse gekoppelt',
      announcement:
        '[SYSTEM] RENPHO-Sensorik erfolgreich synchronisiert. Muskelmasse, Körperfett und Wasserwerte werden nun im Status-Fenster erfasst.',
      reward: 'Erweiterte Status-Ansicht freigeschaltet.',
    },
    voice_commander: {
      title: 'Befehl per Stimme („Arise“)',
      announcement:
        '[SYSTEM] Sprachbefehl erkannt! Du steuerst deine Status-Werte ohne Umwege per Stimme.',
      reward: 'Komfort-Skill: Sprachsteuerung freigeschaltet.',
    },
    water_troll_immune: {
      title: 'Schatten-Trend gemeistert',
      announcement:
        '[SYSTEM] Trotz höherem Tageswert fällt dein 7-Tage-Trend weiter. Du lässt dich nicht von Täuschungen aufhalten.',
      reward: 'Willenskraft +20.',
    },
    lost_1kg: {
      title: 'Level Up! Erster Meilenstein (−1 kg)',
      announcement:
        '[SYSTEM] Körpergewicht um 1,0 kg reduziert. Deine Ausdauer und Beweglichkeit steigen spürbar an.',
      reward: 'Aufstieg Richtung D-Rang · +1 kg Leichtigkeit.',
    },
    lost_5kg: {
      title: 'Boss-Gate geklärt (−5 kg)',
      announcement:
        '[SYSTEM] 5,0 kg verloren! Das System stuft dein Durchhaltevermögen als außergewöhnlich ein.',
      reward: 'A-Rang Belohnung: Spürbar neue Körperkraft & Stolz.',
    },
    first_workout: {
      title: 'Erstes Training abgeschlossen',
      announcement:
        '[SYSTEM] Erste Sporteinheit im Tagesplan abgehakt! Dein dynamisches Tages-Kalorienziel wurde automatisch angepasst.',
      reward: 'Stärke +5 · Ausdauer +5.',
    },
    routine_builder: {
      title: 'Daily Quest gemeistert',
      announcement:
        '[SYSTEM] Erste tägliche Routine erfolgreich abgehakt. Kleine tägliche Quests machen aus E-Rang-Huntern Legenden.',
      reward: 'Passiver Skill: Gewohnheits-Aufbau.',
    },
    routine_streak_7: {
      title: '7er Daily-Quest-Streak',
      announcement:
        '[SYSTEM] Eine Routine siebenmal in Folge ohne Lücke durchgezogen! Disziplin-Stufe spürbar erhöht.',
      reward: 'B-Rang Bonus: Unerschütterlicher Rhythmus.',
    },
    sport_week_3: {
      title: 'Trainings-Serie (3 Einheiten)',
      announcement:
        '[SYSTEM] Drei Sporteinheiten abgeschlossen. Dein Körper passt sich an und verbrennt zuverlässig mehr Energie.',
      reward: 'A-Rang Passiv: Aktiver Stoffwechsel.',
    },
  },

  demon_slayer: {
    dungeon_entry: {
      title: 'Endauslese angetreten',
      announcement:
        'Du hast deine Ausgangslage mit offenem Blick angenommen. Jeder große Weg im Corps beginnt mit diesem ersten ruhigen Schritt.',
      reward: 'Aufnahme als Mizunoto – deine Chronik beginnt heute.',
    },
    why_anchor: {
      title: 'Flamme im Herzen',
      announcement:
        'Du hast dein persönliches Warum festgehalten. Wenn die Müdigkeit kommt, wird genau diese Flamme dich tragen.',
      reward: 'Innerer Fokus gestärkt.',
    },
    water_mage: {
      title: 'Wasser-Atmung · Erste Form',
      announcement:
        'Dein tägliches Wasserziel ist vollkommen erfüllt. Ruhig, fließend und klar – dein Körper dankt es dir.',
      reward: 'Gleichgewicht & ruhiger Appetit.',
    },
    habit_starter: {
      title: 'Beständige Übung (3 Messungen)',
      announcement:
        'Dreimal in Ruhe hingeschaut. Nicht die einzelne große Tat, sondern stille Wiederholung formt wahre Stärke.',
      reward: 'Fortschritt in deiner täglichen Technik.',
    },
    trend_master: {
      title: 'Ruhiger Atem (7-Tage-Trend)',
      announcement:
        'Sieben Tage Achtsamkeit. Wie eine ruhige Wasseroberfläche lässt du dich von einzelnen Wellen nicht beirren.',
      reward: 'Gelassenheit gegenüber Schwankungen.',
    },
    lost_1kg: {
      title: 'Erste Hürde gemeistert (−1 kg)',
      announcement:
        'Ein ganzes Kilogramm leichter! Halte genau diesen ruhigen, nachhaltigen Rhythmus bei.',
      reward: 'Ehrenvoller erster Meilenstein.',
    },
    lost_5kg: {
      title: 'Starke Klinge (−5 kg)',
      announcement:
        'Fünf Kilogramm abgelegt – durch pure Disziplin ohne Extreme. Selbst ein Hashira würde anerkennend nicken.',
      reward: 'Gold-Siegel deiner Ausdauer.',
    },
    first_workout: {
      title: 'Erste Trainingseinheit',
      announcement:
        'Du hast deine erste Sporteinheit vollendet. Körper und Atem arbeiten heute spürbar im Einklang.',
      reward: 'Stärkung deiner Ausdauer.',
    },
    routine_builder: {
      title: 'Tägliche Übung begonnen',
      announcement:
        'Die erste eigene Routine ist abgehakt. Wie beim Schwerttraining liegt die wahre Kraft in den stillen Wiederholungen.',
      reward: 'Grundstein der Beständigkeit.',
    },
    routine_streak_7: {
      title: 'Sieben Tage im Gleichklang',
      announcement:
        'Sieben Fälligkeitstage in Folge eine Routine gemeistert – ruhige Disziplin in Reinform.',
      reward: 'Silber-Siegel der Beständigkeit.',
    },
    sport_week_3: {
      title: 'Starke Trainings-Disziplin',
      announcement:
        'Drei abgeschlossene Sporteinheiten – dein Körper wird mit jeder Einheit widerstandsfähiger.',
      reward: 'Gold-Siegel der Körperkraft.',
    },
  },

  the_division: {
    dungeon_entry: {
      title: 'SHD-Uplink aktiviert',
      announcement:
        'ISAC // Agent online. Biometrische Basisdaten und Zielparameter erfolgreich im SHD-Netzwerk hinterlegt.',
      reward: 'Freigabe: Einsatz-Dashboard & Bedarfs-Telemetrie.',
    },
    why_anchor: {
      title: 'Missions-Direktive gesetzt',
      announcement:
        'ISAC // Primärmotivation gespeichert. Bei sinkender Einsatzmoral ruft ISAC deine persönliche Direktive ab.',
      reward: 'Einsatz-Fokus +15 %.',
    },
    water_mage: {
      title: 'Feld-Hydration 100 %',
      announcement:
        'ISAC // Flüssigkeitshaushalt im grünen Bereich. Optimale Leistungsfähigkeit für den restlichen Einsatztag bestätigt.',
      reward: 'Standard-Cache · Vitalwerte stabil.',
    },
    habit_starter: {
      title: 'Regelmäßige Lage-Meldung',
      announcement:
        'ISAC // 3 Messungen im Logbuch. Datendichte steigt – verlässliche Einsatz-Routine im Aufbau.',
      reward: 'Feld-Status bestätigt.',
    },
    renpho_alchemist: {
      title: 'RENPHO-Sensorik gekoppelt',
      announcement:
        'ISAC // Vollständige Körperzusammensetzung importiert. Alle biometrischen Sensordaten stehen nun bereit.',
      reward: 'Taktische Telemetrie vollständig.',
    },
    water_troll_immune: {
      title: 'Fehlalarm ignoriert',
      announcement:
        'ISAC // Tageswert leicht erhöht, aber 7-Tage-Trend weiterhin im Sinkflug. Störsignal erfolgreich als Wasserschwankung klassifiziert.',
      reward: 'Taktische Ruhe bewahrt.',
    },
    lost_1kg: {
      title: 'Sektor 1 gesichert (−1 kg)',
      announcement:
        'ISAC // Erstes Kilogramm Zielreduktion bestätigt. Kurs stimmt – weiter nach Plan, Agent.',
      reward: 'Feld-Cache freigeschaltet.',
    },
    lost_5kg: {
      title: 'Prioritätsziel erreicht (−5 kg)',
      announcement:
        'ISAC // 5,0 kg Reduktion verifiziert. Herausragende Einsatz-Disziplin – Sicherheitsfreigabe erhöht.',
      reward: 'Spezial-Cache & spürbare Entlastung.',
    },
    first_workout: {
      title: 'Feld-Training verifiziert',
      announcement:
        'ISAC // Erste Sporteinheit im Einsatzplan abgeschlossen. Dynamischer Energiebedarf automatisch neu kalibriert.',
      reward: 'Standard-Cache · Leistungs-Telemetrie aktiv.',
    },
    routine_builder: {
      title: 'SHD-Protokoll etabliert',
      announcement:
        'ISAC // Erste interne Tagesroutine abgehakt. Standard-Protokolle halten deinen Einsatzplan stabil.',
      reward: 'Einsatz-Struktur +10 %.',
    },
    routine_streak_7: {
      title: '7er Protokoll-Streak',
      announcement:
        'ISAC // Sieben erfolgreiche Protokoll-Durchläufe in Folge bestätigt. Maximale Verlässlichkeit, Agent.',
      reward: 'Feld-Cache · Hohe Einsatz-Konstanz.',
    },
    sport_week_3: {
      title: 'Aktive Trainings-Serie',
      announcement:
        'ISAC // Drei Sporteinheiten erfolgreich verbucht. Ausdauer- und Stoffwechselwerte steigen messbar.',
      reward: 'Spezial-Cache · Fitness-Stufe erhöht.',
    },
  },

  calm_science: {
    dungeon_entry: {
      title: 'Startpunkt dokumentiert',
      announcement:
        'Dein persönliches Profil und dein wissenschaftlicher Kalorien- & Makrobedarf sind sauber eingerichtet.',
      reward: 'Klare, nachvollziehbare Ausgangsbasis.',
    },
    why_anchor: {
      title: 'Persönliches Warum notiert',
      announcement:
        'Du hast deine eigene Motivation schriftlich festgehalten – ein bewährter Anker für langfristige Veränderungen.',
      reward: 'Klare Ausrichtung für schwierige Tage.',
    },
    water_mage: {
      title: 'Tages-Trinkziel erreicht',
      announcement:
        'Du hast heute dein empfohlenes Wasserziel erreicht – gut für Konzentration, Stoffwechsel und Sättigungsgefühl.',
      reward: 'Optimaler Flüssigkeitshaushalt.',
    },
    water_troll_immune: {
      title: 'Trend vor Tageswert',
      announcement:
        'Dein Tagesgewicht lag kurzfristig über dem Schnitt, doch der 7-Tage-Trend sinkt weiter – genau dafür ist die Trendlinie da.',
      reward: 'Entspannter Umgang mit normalen Schwankungen.',
    },
    lost_1kg: {
      title: 'Erstes Kilogramm geschafft (−1 kg)',
      announcement:
        'Du liegst ein ganzes Kilogramm unter deinem Startgewicht. Ein toller erster Beweis, dass dein Defizit funktioniert.',
      reward: 'Nachhaltiger Fortschritt sichtbar.',
    },
    lost_5kg: {
      title: 'Fünf Kilogramm geschafft (−5 kg)',
      announcement:
        'Fünf Kilogramm weniger – das entlastet Gelenke, Kreislauf und Alltag bereits messbar. Starke Leistung!',
      reward: 'Großer gesundheitlicher Meilenstein.',
    },
    first_workout: {
      title: 'Erste Sporteinheit abgeschlossen',
      announcement:
        'Deine erste Bewegungseinheit im Tagesplan ist erledigt und wird automatisch für deinen Tagesbedarf berücksichtigt.',
      reward: 'Aktiver Stoffwechsel & spürbar bessere Laune.',
    },
    routine_builder: {
      title: 'Erste Routine abgehakt',
      announcement:
        'Du hast deine erste Morgen- oder Tagesroutine umgesetzt – genau solche kleinen Bausteine tragen langfristig.',
      reward: 'Verlässlicher Anker im Alltag.',
    },
    routine_streak_7: {
      title: '7er Routine-Serie',
      announcement:
        'Eine Routine siebenmal am Stück durchgezogen – langsam wird aus bewusster Mühe echte Gewohnheit.',
      reward: 'Stabile Alltags-Routine.',
    },
    sport_week_3: {
      title: 'Drei Sporteinheiten gemeistert',
      announcement:
        'Bereits drei geplante Trainingseinheiten umgesetzt – ein starker Schutz für Muskulatur und Ausdauer beim Abnehmen.',
      reward: 'Nachhaltiges Bewegungs-Momentum.',
    },
  },
};

export interface Phase2AchievementContext {
  calendarEvents?: CalendarEvent[];
  routines?: Routine[];
  routineCompletions?: RoutineCompletion[];
  maxRoutineStreak?: number;
  workoutSessions?: WorkoutSession[];
}

export interface Phase2CoachContext {
  sportKcal: number;
  completedSportSessions: number;
  plannedSportSessions: number;
  routinesDone: number;
  routinesTotal: number;
}

export function evaluateAchievements(
  profile: HealthProfile,
  measurements: BodyMeasurement[],
  trendSeries: WeightTrendPoint[],
  photos: ProgressPhoto[],
  links: MotivationLink[],
  todayCheckin?: DailyCheckin | null,
  waterTargetMl = 2500,
  themeId: MotivationThemeId = profile.motivation_theme ?? 'dungeon_ai',
  phase2?: Phase2AchievementContext,
): AchievementItem[] {
  const latestWeight = measurements[0]?.weight_kg ?? profile.start_weight_kg;
  const lostKg = Math.max(0, Number((profile.start_weight_kg - latestWeight).toFixed(2)));
  const totalToLose = Math.max(0, profile.start_weight_kg - profile.target_weight_kg);
  const goalPct = totalToLose > 0.1 ? Math.min(100, Math.round((lostKg / totalToLose) * 100)) : 0;

  const uniqueDays = trendSeries.length;
  const hasRenpho = measurements.some((m) => m.source === 'renpho_csv');
  const hasVoice = measurements.some((m) => m.source === 'voice');
  const completedSportCount = (phase2?.calendarEvents ?? []).reduce(
    (sum, ev) => sum + (ev.category === 'sport' ? ev.completed_dates.length : 0),
    0,
  );
  const routineCompletionCount = (phase2?.routineCompletions ?? []).length;
  const maxRoutineStreak = phase2?.maxRoutineStreak ?? 0;
  const workoutSessions = phase2?.workoutSessions ?? [];
  const loggedWorkoutCount = workoutSessions.length;
  const totalTonnageKg = workoutSessions.reduce(
    (sum, s) => sum + Math.max(0, Number(s.total_volume_kg || 0)),
    0,
  );

  let survivedWaterTroll = false;
  for (let i = 1; i < trendSeries.length; i++) {
    const prev = trendSeries[i - 1];
    const curr = trendSeries[i];
    if (curr.weightKg > curr.trend7dKg + 0.1 && curr.trend7dKg < prev.trend7dKg) {
      survivedWaterTroll = true;
      break;
    }
  }

  const clampPct = (val: number) => Math.max(0, Math.min(100, Math.round(val)));

  const baseList: AchievementItem[] = [
    {
      id: 'dungeon_entry',
      title: 'Willkommen auf Ebene 1!',
      subtitle: 'Gesundheits-Onboarding abgeschlossen',
      announcement:
        'NEUES ACHIEVEMENT! Du hast dich freiwillig der furchterregendsten Maschine im Badezimmer gestellt und deine echten Eckdaten eingetragen. Mutig. Leicht verwegen, aber mutig.',
      reward:
        'Eine imaginäre Starter-Bronze-Box und das beruhigende Gefühl, dass der schwerste Schritt schon geschafft ist.',
      tier: 'bronze',
      unlocked: profile.onboarding_completed,
      progressPct: profile.onboarding_completed ? 100 : 0,
      progressLabel: profile.onboarding_completed ? 'Freigeschaltet' : 'Onboarding offen',
    },
    {
      id: 'why_anchor',
      title: 'Anker gesetzt',
      subtitle: 'Persönliches „Warum“ im Profil hinterlegt',
      announcement:
        'NEUES ACHIEVEMENT! Du hast klar benannt, WOFÜR du das Ganze durchziehst. Zahlen sind gut – aber ein echtes Warum zieht dich auch an verregneten Dienstagen durch!',
      reward: '+15 mentale Standhaftigkeit gegen spontane Sofa-Angriffe.',
      tier: 'bronze',
      unlocked: Boolean(profile.personal_why?.trim()),
      progressPct: profile.personal_why?.trim() ? 100 : 0,
      progressLabel: profile.personal_why?.trim() ? 'Warum gespeichert' : 'Im Profil eintragen',
    },
    {
      id: 'water_mage',
      title: 'Wasser-Magier',
      subtitle: 'Tages-Wasserziel einmal komplett gefüllt',
      announcement:
        'NEUES ACHIEVEMENT! Dein Flüssigkeitshaushalt strahlt vor Glück. Fun Fact: Oft meldet das Gehirn „Hunger“, obwohl es eigentlich nur ein großes Glas Wasser wollte!',
      reward: 'Passiver Buff: +10 Klarheit im Kopf & weniger Fake-Hunger.',
      tier: 'bronze',
      unlocked: (todayCheckin?.water_ml ?? 0) >= waterTargetMl,
      progressPct: clampPct(((todayCheckin?.water_ml ?? 0) / Math.max(1, waterTargetMl)) * 100),
      progressLabel: `${((todayCheckin?.water_ml ?? 0) / 1000).toFixed(2)} / ${(waterTargetMl / 1000).toFixed(2)} L`,
    },
    {
      id: 'habit_starter',
      title: 'Gewohnheits-Täter',
      subtitle: '3 Messungen erfasst',
      announcement:
        'NEUES ACHIEVEMENT! Dreimal gemessen – das ist offiziell kein Versehen mehr, sondern der Beginn einer Routine. Das System ist dezent beeindruckt (wird es aber nie laut zugeben).',
      reward: 'Ein virtueller goldener Aufkleber. Kalorienfrei, leider nicht essbar.',
      tier: 'bronze',
      unlocked: measurements.length >= 3,
      progressPct: clampPct((measurements.length / 3) * 100),
      progressLabel: `${Math.min(measurements.length, 3)} / 3 Messungen`,
    },
    {
      id: 'trend_master',
      title: 'Herr des 7-Tage-Trends',
      subtitle: 'An 7 verschiedenen Tagen gewogen',
      announcement:
        'NEUES ACHIEVEMENT! Eine volle Woche Messdaten! Ab jetzt siehst du durch die Matrix und lässt dich von fiesen Salz-und-Wasser-Sprüngen nicht mehr aus der Ruhe bringen.',
      reward: '+10 Resistenz gegen morgendliche Waagen-Panik.',
      tier: 'silver',
      unlocked: uniqueDays >= 7,
      progressPct: clampPct((uniqueDays / 7) * 100),
      progressLabel: `${Math.min(uniqueDays, 7)} / 7 Tage`,
    },
    {
      id: 'renpho_alchemist',
      title: 'Daten-Alchemist',
      subtitle: 'RENPHO-Health-CSV importiert',
      announcement:
        'NEUES ACHIEVEMENT! Du hast deine smarte Waage mit der Zentrale verkabelt. Körperfett, Muskelmasse, Körperwasser – volle Telemetrie aktiviert!',
      reward: 'Ein imaginärer weißer Laborkittel (sportlich tailliert).',
      tier: 'silver',
      unlocked: hasRenpho,
      progressPct: hasRenpho ? 100 : 0,
      progressLabel: hasRenpho ? 'RENPHO verbunden' : '1. CSV-Import offen',
    },
    {
      id: 'voice_commander',
      title: 'Sprich, Sterblicher!',
      subtitle: 'Erste Messung per Spracheingabe',
      announcement:
        'NEUES ACHIEVEMENT! Tippen ist was für Level-1-Anfänger. Du diktierst deinem Gesundheits-System deine Werte einfach zu. Sehr herrschaftlich.',
      reward: 'Eine silberne Mikrofon-Kiste (enthält 100 % gute Laune und 200 % Stil).',
      tier: 'bronze',
      unlocked: hasVoice,
      progressPct: hasVoice ? 100 : 0,
      progressLabel: hasVoice ? 'Eingesprochen' : '1× Mikrofon nutzen',
    },
    {
      id: 'evidence_a',
      title: 'Beweismittel A',
      subtitle: 'Erstes Fortschrittsfoto gespeichert',
      announcement:
        'NEUES ACHIEVEMENT! Dein erstes Fortschrittsfoto liegt sicher im privaten Tresor. Dein Zukunfts-Ich in ein paar Monaten wird dir dafür eine stehende Ovation geben – versprochen!',
      reward: '+15 Mut und ein vorbestellter „Krass, schau mal wie weit ich bin“-Moment.',
      tier: 'bronze',
      unlocked: photos.length >= 1,
      progressPct: photos.length >= 1 ? 100 : 0,
      progressLabel: `${Math.min(photos.length, 1)} / 1 Foto`,
    },
    {
      id: 'time_traveler',
      title: 'Zeitreisender',
      subtitle: 'Vorher/Nachher-Vergleich mit 2+ Fotos',
      announcement:
        'NEUES ACHIEVEMENT! Zwei Fotos im Tresor – der Vorher/Nachher-Vergleich ist scharf! Die Waage kennt nur eine Zahl, aber Bilder erzählen die echte Geschichte.',
      reward: 'Die offizielle Vorher/Nachher-Linse (+25 Motivation bei jedem Blick).',
      tier: 'silver',
      unlocked: photos.length >= 2,
      progressPct: clampPct((photos.length / 2) * 100),
      progressLabel: `${Math.min(photos.length, 2)} / 2 Fotos`,
    },
    {
      id: 'first_idol',
      title: 'Gilde der Vorbilder',
      subtitle: 'Ersten Influencer / Motivations-Link gespeichert',
      announcement:
        'NEUES ACHIEVEMENT! Du hast dir dein erstes Vorbild an dein Board gepinnt. Selbst die härtesten Kämpfer brauchen gute Inspiration für zähe Tage.',
      reward: '+5 Fokus immer dann, wenn die Couch verdächtig laut nach dir ruft.',
      tier: 'bronze',
      unlocked: links.length >= 1,
      progressPct: links.length >= 1 ? 100 : 0,
      progressLabel: `${Math.min(links.length, 1)} / 1 Vorbild`,
    },
    {
      id: 'inspiration_council',
      title: 'Rat der Inspiration',
      subtitle: '3 Vorbilder oder Videos gesammelt',
      announcement:
        'NEUES ACHIEVEMENT! Drei Vorbilder auf deinem Board! Ausreden haben ab sofort offiziell Hausverbot.',
      reward: 'Passiver Buff: +12 % Durchhaltevermögen nach Feierabend.',
      tier: 'silver',
      unlocked: links.length >= 3,
      progressPct: clampPct((links.length / 3) * 100),
      progressLabel: `${Math.min(links.length, 3)} / 3 Vorbilder`,
    },
    {
      id: 'water_troll_immune',
      title: 'Immun gegen den Wasser-Troll',
      subtitle: 'Tagesgewicht höher, aber 7-Tage-Trend fällt weiter',
      announcement:
        'NEUES ACHIEVEMENT! Die Waage hat versucht, dich mit einer gemeinen Wasserschwankung zu ärgern – aber dein 7-Tage-Trend sinkt trotzdem weiter. Wissenschaft schlägt Bauchgefühl!',
      reward: '+20 Gelassenheit. Der Wasser-Troll zieht beleidigt ab.',
      tier: 'silver',
      unlocked: survivedWaterTroll,
      progressPct: survivedWaterTroll ? 100 : 0,
      progressLabel: survivedWaterTroll ? 'Trend besiegt Schwankung' : 'Kommt von ganz allein',
    },
    {
      id: 'lost_1kg',
      title: 'Vier Päckchen Butter leichter (−1 kg)',
      subtitle: 'Erstes ganzes Kilogramm geschafft',
      announcement:
        'NEUES ACHIEVEMENT! Ein ganzes Kilo weg! Stell dir vor, du müsstest ab heute vier Päckchen Butter weniger in deinem Rucksack durch den Tag tragen. Exakt das hast du gerade abgelegt!',
      reward: 'Bronze-Beutetruhe voller purer Erleichterung.',
      tier: 'bronze',
      unlocked: lostKg >= 1,
      progressPct: clampPct((lostKg / 1) * 100),
      progressLabel: `${Math.min(lostKg, 1).toFixed(1)} / 1,0 kg`,
    },
    {
      id: 'lost_2_5kg',
      title: 'Schwerkraft? Überbewertet! (−2,5 kg)',
      subtitle: '2,5 kg unter Startgewicht',
      announcement:
        'NEUES ACHIEVEMENT! Zweieinhalb Kilo weniger! Dein altes Ich würde langsam ziemlich neugierig fragen, was dein Geheimnis ist. Spoiler: Dranbleiben!',
      reward: 'Silberne Beutetruhe + merklich leichtere Schritte auf jeder Treppe.',
      tier: 'silver',
      unlocked: lostKg >= 2.5,
      progressPct: clampPct((lostKg / 2.5) * 100),
      progressLabel: `${Math.min(lostKg, 2.5).toFixed(1)} / 2,5 kg`,
    },
    {
      id: 'lost_5kg',
      title: 'Fünf-Kilo-Bezwinger (−5 kg)',
      subtitle: '5 kg unter Startgewicht',
      announcement:
        'NEUES ACHIEVEMENT! FÜNF KILO! Das ist ein ganzer Sack Kartoffeln, den du einfach abgestellt hast. Das System steht auf und klatscht – und das passiert extrem selten.',
      reward:
        'Goldene Beutetruhe! Inhalt: Ein engeres Gürtelloch und verdammt viel berechtigter Stolz.',
      tier: 'gold',
      unlocked: lostKg >= 5,
      progressPct: clampPct((lostKg / 5) * 100),
      progressLabel: `${Math.min(lostKg, 5).toFixed(1)} / 5,0 kg`,
    },
    {
      id: 'quarter_way',
      title: 'Viertelmeilen-Meister (25 %)',
      subtitle: 'Ein Viertel des Weges zum Zielgewicht',
      announcement:
        'NEUES ACHIEVEMENT! 25 % der gesamten Strecke geschafft! Keine Eintagsfliege, keine Crash-Diät – du baust dir gerade ein dauerhaft gesünderes Leben.',
      reward: 'Ehrentitel freigeschaltet: „Unaufhaltsam im Aufbau“.',
      tier: 'gold',
      unlocked: totalToLose > 0.1 && goalPct >= 25,
      progressPct: clampPct((goalPct / 25) * 100),
      progressLabel: `${Math.min(goalPct, 25)} / 25 %`,
    },
    {
      id: 'first_workout',
      title: 'Bewegungs-Funke gezündet',
      subtitle: 'Erste Sporteinheit im Tagesplan abgehakt',
      announcement:
        'NEUES ACHIEVEMENT! Du hast nicht nur Sport geplant, sondern ihn tatsächlich durchgezogen! Das System rechnet deine verdienten Aktivitäts-Kalorien sofort aufs Tagesziel an.',
      reward: 'Bronze-Beutetruhe + spürbar freie Endorphine.',
      tier: 'bronze',
      unlocked: completedSportCount >= 1,
      progressPct: completedSportCount >= 1 ? 100 : 0,
      progressLabel: `${Math.min(completedSportCount, 1)} / 1 Training`,
    },
    {
      id: 'routine_builder',
      title: 'Ritual-Meister in Ausbildung',
      subtitle: 'Erste Morgen- oder Tagesroutine abgehakt',
      announcement:
        'NEUES ACHIEVEMENT! Erste eigene Routine erledigt – ganz ohne deinen Handy-Kalender zuzumüllen! Kleine Gewohnheiten sind die geheimen Cheatcodes im Alltag.',
      reward: '+10 Struktur-Bonus für deinen Tagesstart.',
      tier: 'bronze',
      unlocked: routineCompletionCount >= 1,
      progressPct: routineCompletionCount >= 1 ? 100 : 0,
      progressLabel: `${Math.min(routineCompletionCount, 1)} / 1 Routine`,
    },
    {
      id: 'routine_streak_7',
      title: 'Gewohnheits-Maschine (7er Streak)',
      subtitle: 'Eine Routine 7× in Folge durchgezogen',
      announcement:
        'NEUES ACHIEVEMENT! Sieben Durchläufe am Stück ohne auszusetzen – das ist ab jetzt offiziell ein Teil von dir. Der innere Schweinehund reicht still seinen Rücktritt ein.',
      reward: 'Silber-Beutetruhe der eisernen Konstanz.',
      tier: 'silver',
      unlocked: maxRoutineStreak >= 7,
      progressPct: clampPct((maxRoutineStreak / 7) * 100),
      progressLabel: `${Math.min(maxRoutineStreak, 7)} / 7 Serie`,
    },
    {
      id: 'sport_week_3',
      title: 'Aktiver Kämpfer (3 Sporteinheiten)',
      subtitle: '3 Sporteinheiten im Tagesplan abgeschlossen',
      announcement:
        'NEUES ACHIEVEMENT! Drei abgeschlossene Sporteinheiten! Deine Muskeln bleiben geschützt, dein Verbrauch steigt und das Kaloriendefizit fühlt sich spürbar entspannter an.',
      reward: 'Gold-Beutetruhe + dauerhafter Energie-Boost.',
      tier: 'gold',
      unlocked: completedSportCount >= 3,
      progressPct: clampPct((completedSportCount / 3) * 100),
      progressLabel: `${Math.min(completedSportCount, 3)} / 3 Trainings`,
    },
    {
      id: 'first_logged_workout',
      title: 'Eisen-Debüt (1. Trainings-Log)',
      subtitle: 'Erstes Training mit Satz-Notation abgeschlossen',
      announcement:
        'NEUES ACHIEVEMENT! Erstes echtes Trainingsprotokoll im Kasten! Ab jetzt weißt du bei jedem Satz genau, was du letztes Mal bewegt hast – willkommen beim Progressive Overload!',
      reward: 'Bronze-Beutetruhe + Muskel-Gedächtnis-Buff.',
      tier: 'bronze',
      unlocked: loggedWorkoutCount >= 1,
      progressPct: loggedWorkoutCount >= 1 ? 100 : 0,
      progressLabel: `${Math.min(loggedWorkoutCount, 1)} / 1 Workout`,
    },
    {
      id: 'iron_tonnage_10t',
      title: '10-Tonnen-Beweger',
      subtitle: 'Insgesamt 10.000 kg Trainingsvolumen bewegt',
      announcement:
        'NEUES ACHIEVEMENT! Über 10 Tonnen Gesamtvolumen bewegt! Das entspricht grob einem ausgewachsenen Schulbus – Satz für Satz, sauber geloggt.',
      reward: 'Gold-Beutetruhe der schweren Scheiben.',
      tier: 'gold',
      unlocked: totalTonnageKg >= 10000,
      progressPct: clampPct((totalTonnageKg / 10000) * 100),
      progressLabel: `${Math.round(Math.min(totalTonnageKg, 10000)).toLocaleString('de-DE')} / 10.000 kg`,
    },
    {
      id: 'halfway_hero',
      title: 'Bergfest! (50 % vom Ziel)',
      subtitle: 'Die Hälfte der Strecke ist geschafft',
      announcement:
        'NEUES ACHIEVEMENT! HALBZEIT! Wer bis hierhin gekommen ist, weiß ganz genau, dass er auch die zweite Hälfte packt. Ab jetzt zählt der Countdown!',
      reward: 'Platin-Beutetruhe (symbolisch, garantiert kalorienfrei, maximal verdient).',
      tier: 'platinum',
      unlocked: totalToLose > 0.1 && goalPct >= 50,
      progressPct: clampPct((goalPct / 50) * 100),
      progressLabel: `${Math.min(goalPct, 50)} / 50 %`,
    },
  ];

  const overrides = THEME_ACHIEVEMENT_OVERRIDES[themeId];
  if (!overrides) return baseList;

  const themeCfg = getThemeConfig(themeId);
  return baseList.map((item) => {
    const custom = overrides[item.id];
    if (custom) {
      return {
        ...item,
        title: custom.title ?? item.title,
        announcement: custom.announcement ?? item.announcement,
        reward: custom.reward ?? item.reward,
      };
    }
    // Bei übrigen Achievements das Präfix sauber an die gewählte Welt angleichen
    return {
      ...item,
      announcement: item.announcement.replace(/^NEUES ACHIEVEMENT!/, `${themeCfg.achievementPopupLabel}`),
    };
  });
}

function getThemePrefixTag(themeId: MotivationThemeId, kind: 'sleep' | 'mood' | 'trend' | 'progress' | 'quest' | 'rule'): string {
  const map: Record<MotivationThemeId, Record<typeof kind, string>> = {
    dungeon_ai: {
      sleep: 'SYSTEM-SCHUTZSCHILD · SCHLAF',
      mood: 'DEIN ANKER FÜR ZÄHE TAGE',
      trend: 'SYSTEM-DURCHSAGE · TREND',
      progress: 'FORTSCHRITTS-CHECK',
      quest: 'NEBENQUEST VERFÜGBAR',
      rule: 'DUNGEON-REGEL #1',
    },
    solo_leveling: {
      sleep: '[SYSTEM] REGENERATIONS-HINWEIS',
      mood: '[SYSTEM] WILLENSKRAFT-ANKER',
      trend: '[SYSTEM] STATUS-ANALYSE',
      progress: '[SYSTEM] LEVEL-FORTSCHRITT',
      quest: '[DAILY QUEST] OPTION',
      rule: '[SYSTEM] HUNTER-PRINZIP',
    },
    demon_slayer: {
      sleep: 'ATEM-RUHE · REGENERATION',
      mood: 'FLAMME IM HERZEN',
      trend: 'RUHIGER BLICK · TREND',
      progress: 'CHRONIK-FORTSCHRITT',
      quest: 'ÜBUNGS-IMPULS',
      rule: 'WEG DER BESTÄNDIGKEIT',
    },
    the_division: {
      sleep: 'ISAC // VITAL-WARNUNG',
      mood: 'ISAC // PRIMÄR-DIREKTIVE',
      trend: 'ISAC // TELEMETRIE-TREND',
      progress: 'ISAC // EINSATZFORTSCHRITT',
      quest: 'SHD // NEBEN-DIREKTIVE',
      rule: 'SHD // FELD-DOKTRIN',
    },
    calm_science: {
      sleep: 'SCHLAF & STOFFWECHSEL',
      mood: 'DEIN PERSÖNLICHES WARUM',
      trend: '7-TAGE-TREND',
      progress: 'FORTSCHRITT',
      quest: 'TIPP',
      rule: 'WISSENSCHAFTS-PRINZIP',
    },
  };
  return map[themeId][kind];
}

export function buildCoachMessages(
  profile: HealthProfile,
  summary: NutritionSummary,
  trendSeries: WeightTrendPoint[],
  photosCount: number,
  linksCount: number,
  todayCheckin?: DailyCheckin | null,
  themeId: MotivationThemeId = profile.motivation_theme ?? 'dungeon_ai',
  phase2Today?: Phase2CoachContext,
): CoachMessage[] {
  const defaultAlias: Record<MotivationThemeId, string> = {
    dungeon_ai: 'Crawler',
    solo_leveling: 'Hunter',
    demon_slayer: 'Gefährte',
    the_division: 'Agent',
    calm_science: 'du',
  };
  const name = profile.display_name || defaultAlias[themeId];
  const messages: CoachMessage[] = [];

  // 0. Empathischer Check-in-Kontext (Schlaf / Energie)
  if (todayCheckin?.sleep_quality === 'short') {
    messages.push({
      id: 'short_sleep_empathy',
      tag: getThemePrefixTag(themeId, 'sleep'),
      headline:
        themeId === 'the_division'
          ? `Schlafdefizit erkannt, Agent ${name} – ruhig bleiben`
          : themeId === 'solo_leveling'
            ? `Regeneration niedrig, ${name} – kein Risiko heute`
            : `Kurze Nacht gehabt, ${name}? Mach heute entspannt!`,
      body: 'Wissenschaftlicher Fakt: Schlafmangel dreht das Hungerhormon Ghrelin kurzfristig höher und bindet etwas mehr Wasser. Kein Stress heute – trink gut, nimm dein Protein mit und gönn dir heute Abend etwas früher Ruhe.',
      tone: 'reassure',
    });
  }

  if (todayCheckin?.mood_level === 'low') {
    messages.push({
      id: 'low_mood_why',
      tag: getThemePrefixTag(themeId, 'mood'),
      headline: 'Heute zählt nur Dranbleiben – nicht Perfektion',
      body: profile.personal_why?.trim()
        ? `Erinnerung an dein eigenes Warum: „${profile.personal_why.trim()}“ – Ein ruhiger, solider Tag reicht heute vollkommen. Du bist weiter im Spiel!`
        : 'An zähen Tagen musst du keine Rekorde brechen. Einfach eine gute nächste Mahlzeit und genug Wasser – morgen fühlt sich alles schon wieder leichter an.',
      tone: 'reassure',
    });
  }

  // 0b. Phase 2: Heutige Sport- & Routine-Impulse
  if (phase2Today) {
    if (phase2Today.completedSportSessions > 0 && phase2Today.sportKcal > 0) {
      messages.push({
        id: 'sport_completed_today',
        tag: getThemePrefixTag(themeId, 'progress'),
        headline: `Stark bewegt heute: +${phase2Today.sportKcal} kcal Sport-Bonus!`,
        body: `Dein Tages-Kalorienziel wurde automatisch um deine Aktivität erhöht. Nimm heute nach dem Training entspannt dein Protein mit – dein Körper arbeitet gerade für dich.`,
        tone: 'celebrate',
      });
    } else if (phase2Today.plannedSportSessions > 0 && phase2Today.sportKcal > 0) {
      messages.push({
        id: 'sport_planned_today',
        tag: getThemePrefixTag(themeId, 'quest'),
        headline: `Heute im Plan: +${phase2Today.sportKcal} kcal durch Bewegung`,
        body: `Du hast heute schon ${phase2Today.plannedSportSessions} Sporteinheit${phase2Today.plannedSportSessions > 1 ? 'en' : ''} eingeplant. Sobald du sie erledigst, hak sie im Tagesplan ab – jeder Schritt zählt!`,
        tone: 'push',
      });
    }

    if (phase2Today.routinesTotal > 0 && phase2Today.routinesDone === phase2Today.routinesTotal) {
      messages.push({
        id: 'all_routines_done',
        tag: getThemePrefixTag(themeId, 'progress'),
        headline: `Alle ${phase2Today.routinesTotal} Tagesroutinen heute gemeistert!`,
        body: `Hundert Prozent deiner heutigen Routinen abgehakt – genau diese ruhige Beständigkeit baut deine Streaks auf und macht den Unterschied.`,
        tone: 'celebrate',
      });
    }
  }

  // 1. Kontext: Waage heute höher als gestern, aber 7-Tage-Trend fällt
  if (trendSeries.length >= 2) {
    const latest = trendSeries[trendSeries.length - 1];
    const prev = trendSeries[trendSeries.length - 2];
    if (latest.weightKg > prev.weightKg && latest.trend7dKg <= prev.trend7dKg) {
      messages.push({
        id: 'water_reassure',
        tag: getThemePrefixTag(themeId, 'trend'),
        headline:
          themeId === 'dungeon_ai'
            ? `Der Wasser-Troll versucht es wieder, ${name}!`
            : themeId === 'the_division'
              ? `Tages-Störsignal erkannt – 7-Tage-Trend weiter sauber!`
              : `Normale Wasserschwankung – dein 7-Tage-Trend stimmt!`,
        body: `Die Waage zeigt heute etwas mehr an (${latest.weightKg} kg), aber dein 7-Tage-Trend (${latest.trend7dKg} kg) bleibt stabil oder sinkt sogar. Das sind normale Wasser- und Verdauungsschwankungen – bleib einfach entspannt in deinem Takt!`,
        tone: 'reassure',
      });
    } else if (latest.trend7dKg < prev.trend7dKg) {
      messages.push({
        id: 'trend_down',
        tag: getThemePrefixTag(themeId, 'trend'),
        headline:
          themeId === 'solo_leveling'
            ? `Status-Update: Dein 7-Tage-Trend fällt weiter!`
            : `Dein 7-Tage-Trend zeigt nach unten!`,
        body: `Sauber, ${name}: Dein geglätteter Trend steht jetzt bei ${latest.trend7dKg} kg. Keine Magie, kein Zufall – das ist das Ergebnis deiner eigenen Konstanz. Weiter so!`,
        tone: 'celebrate',
      });
    }
  }

  // 2. Kontext: Bereits abgenommen
  const lostSoFar = Number((profile.start_weight_kg - summary.currentWeightKg).toFixed(1));
  if (lostSoFar >= 0.5) {
    messages.push({
      id: 'lost_progress',
      tag: getThemePrefixTag(themeId, 'progress'),
      headline: `Schon ${lostSoFar.toFixed(1)} kg unter deinem Startpunkt!`,
      body: `Du bist von ${profile.start_weight_kg} kg auf ${summary.currentWeightKg} kg runter. Denk kurz daran: Du musst nicht perfekt sein, du musst nur öfter dranbleiben als aufgeben – und genau das tust du gerade.`,
      tone: 'celebrate',
    });
  }

  // 3. Sanfte Quests (Fotos / Vorbilder)
  if (photosCount === 0) {
    messages.push({
      id: 'quest_photo',
      tag: getThemePrefixTag(themeId, 'quest'),
      headline: 'Sichere dir heute dein „Tag 1“-Foto!',
      body: 'Es kostet kurz Überwindung, aber ein einziges Startfoto im privaten Tresor ist in 8 Wochen der beste Motivations-Booster der Welt – besonders wenn die Waage mal stillsteht, dein Körper sich aber sichtbar verändert.',
      tone: 'push',
    });
  }

  if (linksCount === 0) {
    messages.push({
      id: 'quest_idol',
      tag: getThemePrefixTag(themeId, 'quest'),
      headline: 'Hol dir deine Vorbilder aufs Board',
      body: 'Speichere 1–2 YouTube-Kanäle oder Profile, die dich sofort in gute Stimmung bringen. An zähen Tagen reicht oft ein kurzer Blick, um wieder voll auf Kurs zu sein.',
      tone: 'push',
    });
  }

  // Persönliches "Warum" als wiederkehrender Impuls
  if (profile.personal_why?.trim()) {
    messages.push({
      id: 'personal_why_reminder',
      tag: getThemePrefixTag(themeId, 'mood'),
      headline: 'Wofür du das Ganze machst',
      body: `„${profile.personal_why.trim()}“ – Genau das ist dein Kompass. Jede ruhige Entscheidung heute zahlt direkt darauf ein.`,
      tone: 'push',
    });
  }

  // 4. Zeitlose, theme-gerechte Durchhalte-Sprüche
  messages.push(
    {
      id: 'consistency_beats_perfection',
      tag: getThemePrefixTag(themeId, 'rule'),
      headline:
        themeId === 'solo_leveling'
          ? 'Konstanz schlägt jedes einmalige Power-Up'
          : themeId === 'demon_slayer'
            ? 'Stille Beständigkeit besiegt jede Ungeduld'
            : themeId === 'the_division'
              ? 'Einsatz-Regel: 80 % Konstanz schlägt 100 % Perfektion'
              : '80 % Konstanz schlägt 100 % Perfektion',
      body: `Hey ${name}, ein Tag über dem Kalorienziel ruiniert gar nichts – genauso wenig wie ein einzelner Salat alles löst. Entscheidend ist immer nur die nächste normale Mahlzeit. Du bist voll auf Kurs!`,
      tone: 'humor',
    },
    {
      id: 'protein_shield',
      tag: getThemePrefixTag(themeId, 'rule'),
      headline: `Dein Protein-Schutzschild: ${summary.macros.proteinGrams} g/Tag`,
      body: 'Ausreichend Protein ist beim Abnehmen dein bester Verbündeter: Es schützt deine Muskulatur und hält Heißhunger erstaunlich lange auf Abstand.',
      tone: 'humor',
    },
  );

  return messages;
}
