import { calculateNetSportCalories } from './schedule';
import type {
  ActiveWorkoutDraft,
  ActiveWorkoutSetDraft,
  ExercisePersonalRecord,
  ExerciseProgressPoint,
  MuscleGroup,
  TrainingPlan,
  WorkoutSession,
  WorkoutSetLog,
} from '../types/training';

/**
 * Berechnet die verbrannten Netto-Kalorien einer Trainingseinheit identisch zu Phase 2:
 * Netto-MET = max(0, MET - 1) × Körpergewicht (kg) × Stunden.
 */
export function calculateWorkoutCaloriesKcal(
  durationMinutes: number,
  metValue: number,
  weightKg: number,
): number {
  return calculateNetSportCalories(metValue, durationMinutes, weightKg, null);
}

/**
 * Epley-Formel für das geschätzte 1-Rep-Max (1RM).
 * Bei 1 Wdh. gilt das Gewicht selbst; ab 2 Wdh. gilt weight × (1 + reps / 30).
 */
export function estimateOneRepMax(weightKg: number | null, reps: number | null): number {
  if (!weightKg || weightKg <= 0 || !reps || reps <= 0) return 0;
  if (reps === 1) return Math.round(weightKg * 10) / 10;
  const clampedReps = Math.min(reps, 30);
  return Math.round(weightKg * (1 + clampedReps / 30) * 10) / 10;
}

export function summarizeWorkoutSetDrafts(
  sets: Array<{
    completed: boolean;
    isWarmup?: boolean;
    weightKg?: number | null;
    reps?: number | null;
    weight_kg?: number | null;
    is_warmup?: boolean;
  }>,
): { totalSets: number; totalReps: number; totalVolumeKg: number } {
  let totalSets = 0;
  let totalReps = 0;
  let totalVolumeKg = 0;

  for (const s of sets) {
    if (!s.completed) continue;
    const isWarmup = Boolean(s.isWarmup ?? s.is_warmup);
    const reps = s.reps ?? 0;
    const weight = s.weightKg ?? s.weight_kg ?? 0;
    totalSets += 1;
    if (reps > 0) totalReps += reps;
    if (!isWarmup && weight > 0 && reps > 0) {
      totalVolumeKg += weight * reps;
    }
  }

  return {
    totalSets,
    totalReps,
    totalVolumeKg: Math.round(totalVolumeKg * 10) / 10,
  };
}

/**
 * Liefert die abgeschlossenen Sätze aus der letzten Einheit für eine Übung (Progressive Overload).
 */
export function getLastExercisePerformance(
  exerciseKey: string,
  sessions: WorkoutSession[],
  allSetLogs: WorkoutSetLog[],
): { sessionDate: string; sets: WorkoutSetLog[]; summaryLabel: string } | null {
  const sessionDateById = new Map(sessions.map((s) => [s.id, s.session_date]));
  const matching = allSetLogs.filter(
    (log) => log.exercise_key === exerciseKey && log.completed && sessionDateById.has(log.session_id),
  );
  if (matching.length === 0) return null;

  const sortedSessions = [...sessions].sort((a, b) =>
    b.finished_at.localeCompare(a.finished_at),
  );

  for (const session of sortedSessions) {
    const sets = matching
      .filter((l) => l.session_id === session.id)
      .sort((a, b) => a.set_number - b.set_number);
    if (sets.length > 0) {
      const parts = sets.map((s) => {
        if (s.weight_kg != null && s.weight_kg > 0 && s.reps != null) {
          return `${s.reps}×${formatKgCompact(s.weight_kg)} kg`;
        }
        if (s.reps != null && s.reps > 0) {
          return `${s.reps} Wdh.`;
        }
        if (s.duration_seconds != null && s.duration_seconds > 0) {
          return formatSecondsCompact(s.duration_seconds);
        }
        return '✓';
      });
      return {
        sessionDate: session.session_date,
        sets,
        summaryLabel: parts.join(' · '),
      };
    }
  }

  return null;
}

/**
 * Berechnet persönliche Bestleistungen (PRs) pro Übung über alle bisherigen Sessions.
 */
export function computeExercisePersonalRecords(
  sessions: WorkoutSession[],
  allSetLogs: WorkoutSetLog[],
): ExercisePersonalRecord[] {
  const sessionDateById = new Map(sessions.map((s) => [s.id, s.session_date]));
  const grouped = new Map<string, WorkoutSetLog[]>();

  for (const log of allSetLogs) {
    if (!log.completed || log.is_warmup) continue;
    const list = grouped.get(log.exercise_key) ?? [];
    list.push(log);
    grouped.set(log.exercise_key, list);
  }

  const records: ExercisePersonalRecord[] = [];
  for (const [exerciseKey, logs] of grouped.entries()) {
    let bestWeightKg: number | null = null;
    let bestWeightReps: number | null = null;
    let bestEstimated1RmKg: number | null = null;
    let bestSetVolumeKg: number | null = null;
    let bestReps: number | null = null;
    let bestDurationSeconds: number | null = null;
    let achievedDate = '';

    for (const log of logs) {
      const dateKey = sessionDateById.get(log.session_id) ?? log.created_at?.slice(0, 10) ?? '';
      if (log.weight_kg != null && log.weight_kg > 0) {
        if (
          bestWeightKg == null ||
          log.weight_kg > bestWeightKg ||
          (log.weight_kg === bestWeightKg && (log.reps ?? 0) > (bestWeightReps ?? 0))
        ) {
          bestWeightKg = log.weight_kg;
          bestWeightReps = log.reps ?? null;
          achievedDate = dateKey;
        }
        const e1rm = estimateOneRepMax(log.weight_kg, log.reps);
        if (e1rm > 0 && (bestEstimated1RmKg == null || e1rm > bestEstimated1RmKg)) {
          bestEstimated1RmKg = e1rm;
          if (!achievedDate) achievedDate = dateKey;
        }
        if (log.reps != null && log.reps > 0) {
          const vol = Math.round(log.weight_kg * log.reps * 10) / 10;
          if (bestSetVolumeKg == null || vol > bestSetVolumeKg) {
            bestSetVolumeKg = vol;
          }
        }
      }
      if (log.reps != null && log.reps > 0) {
        if (bestReps == null || log.reps > bestReps) {
          bestReps = log.reps;
          if (!achievedDate) achievedDate = dateKey;
        }
      }
      if (log.duration_seconds != null && log.duration_seconds > 0) {
        if (bestDurationSeconds == null || log.duration_seconds > bestDurationSeconds) {
          bestDurationSeconds = log.duration_seconds;
          if (!achievedDate) achievedDate = dateKey;
        }
      }
    }

    const sample = logs[0];
    records.push({
      exerciseKey,
      exerciseName: sample.exercise_name,
      muscleGroup: sample.muscle_group as MuscleGroup,
      bestWeightKg,
      bestWeightReps,
      bestEstimated1RmKg,
      bestSetVolumeKg,
      bestReps,
      bestDurationSeconds,
      achievedDate,
      totalCompletedSets: logs.length,
    });
  }

  return records.sort((a, b) => {
    const aScore = a.bestEstimated1RmKg ?? a.bestWeightKg ?? a.bestReps ?? 0;
    const bScore = b.bestEstimated1RmKg ?? b.bestWeightKg ?? b.bestReps ?? 0;
    return bScore - aScore;
  });
}

/**
 * Prüft, welche neuen PRs in einem gerade beendeten Workout-Draft geknackt wurden.
 */
export function detectNewPersonalRecords(
  draft: ActiveWorkoutDraft,
  existingRecords: ExercisePersonalRecord[],
): Array<{ exerciseName: string; detail: string }> {
  const byKey = new Map(existingRecords.map((r) => [r.exerciseKey, r]));
  const hits: Array<{ exerciseName: string; detail: string }> = [];

  for (const ex of draft.exercises) {
    const completedWorkSets = ex.sets.filter((s) => s.completed && !s.isWarmup);
    if (completedWorkSets.length === 0) continue;

    const prev = byKey.get(ex.exerciseKey);
    if (!prev) {
      // Erstes Mal geloggt zählt ab dem zweiten Training als PR-Vergleich
      continue;
    }

    let maxWeight = 0;
    let maxE1rm = 0;
    let maxReps = 0;
    for (const s of completedWorkSets) {
      if (s.weightKg != null && s.weightKg > maxWeight) maxWeight = s.weightKg;
      const e1rm = estimateOneRepMax(s.weightKg, s.reps);
      if (e1rm > maxE1rm) maxE1rm = e1rm;
      if (s.reps != null && s.reps > maxReps) maxReps = s.reps;
    }

    if (prev.bestWeightKg != null && maxWeight > prev.bestWeightKg) {
      hits.push({
        exerciseName: ex.exerciseName,
        detail: `Neues Bestgewicht: ${formatKgCompact(maxWeight)} kg (vorher ${formatKgCompact(prev.bestWeightKg)} kg)`,
      });
    } else if (prev.bestEstimated1RmKg != null && maxE1rm > prev.bestEstimated1RmKg + 0.5) {
      hits.push({
        exerciseName: ex.exerciseName,
        detail: `Neues 1RM-Niveau: ${formatKgCompact(maxE1rm)} kg`,
      });
    } else if (prev.bestWeightKg == null && prev.bestReps != null && maxReps > prev.bestReps) {
      hits.push({
        exerciseName: ex.exerciseName,
        detail: `Neue Bestmarke: ${maxReps} Wdh. (vorher ${prev.bestReps})`,
      });
    }
  }

  return hits;
}

/**
 * Erzeugt eine Zeitreihe für den Recharts-Verlauf einer bestimmten Übung.
 */
export function buildExerciseProgressSeries(
  exerciseKey: string,
  sessions: WorkoutSession[],
  allSetLogs: WorkoutSetLog[],
): ExerciseProgressPoint[] {
  const sessionById = new Map(sessions.map((s) => [s.id, s]));
  const bySession = new Map<string, WorkoutSetLog[]>();

  for (const log of allSetLogs) {
    if (log.exercise_key !== exerciseKey || !log.completed || log.is_warmup) continue;
    if (!sessionById.has(log.session_id)) continue;
    const list = bySession.get(log.session_id) ?? [];
    list.push(log);
    bySession.set(log.session_id, list);
  }

  const points: ExerciseProgressPoint[] = [];
  for (const [sessionId, logs] of bySession.entries()) {
    const session = sessionById.get(sessionId);
    if (!session) continue;

    let maxWeightKg = 0;
    let estimated1RmKg = 0;
    let totalVolumeKg = 0;
    let bestReps = 0;

    for (const log of logs) {
      const w = log.weight_kg ?? 0;
      const r = log.reps ?? 0;
      if (w > maxWeightKg) maxWeightKg = w;
      const e1rm = estimateOneRepMax(w, r);
      if (e1rm > estimated1RmKg) estimated1RmKg = e1rm;
      if (w > 0 && r > 0) totalVolumeKg += w * r;
      if (r > bestReps) bestReps = r;
    }

    const [, month, day] = session.session_date.split('-');
    points.push({
      dateKey: session.session_date,
      label: `${day}.${month}.`,
      maxWeightKg: Math.round(maxWeightKg * 10) / 10,
      estimated1RmKg: Math.round(estimated1RmKg * 10) / 10,
      totalVolumeKg: Math.round(totalVolumeKg),
      bestReps,
    });
  }

  return points.sort((a, b) => a.dateKey.localeCompare(b.dateKey));
}

export interface RecentExerciseDaySummary {
  sessionId: string;
  sessionDate: string;
  maxWeightKg: number | null;
  summaryLabel: string;
  sets: WorkoutSetLog[];
}

/**
 * Liefert die letzten N Trainingstage einer Übung zum direkten Vergleich im Workout & Plan.
 */
export function getRecentExerciseHistory(
  exerciseKey: string,
  sessions: WorkoutSession[],
  allSetLogs: WorkoutSetLog[],
  limit = 5,
): RecentExerciseDaySummary[] {
  const sessionIds = new Set(sessions.map((s) => s.id));
  const matching = allSetLogs.filter(
    (log) => log.exercise_key === exerciseKey && log.completed && sessionIds.has(log.session_id),
  );
  if (matching.length === 0) return [];

  const sortedSessions = [...sessions].sort((a, b) =>
    b.finished_at.localeCompare(a.finished_at),
  );

  const result: RecentExerciseDaySummary[] = [];
  for (const session of sortedSessions) {
    if (result.length >= limit) break;
    const sets = matching
      .filter((l) => l.session_id === session.id)
      .sort((a, b) => a.set_number - b.set_number);
    if (sets.length === 0) continue;

    let maxWeightKg: number | null = null;
    const parts = sets.map((s) => {
      if (s.weight_kg != null && s.weight_kg > 0) {
        if (maxWeightKg == null || s.weight_kg > maxWeightKg) {
          maxWeightKg = s.weight_kg;
        }
      }
      if (s.weight_kg != null && s.weight_kg > 0 && s.reps != null) {
        return `${s.reps}×${formatKgCompact(s.weight_kg)} kg`;
      }
      if (s.reps != null && s.reps > 0) {
        return `${s.reps} Wdh.`;
      }
      if (s.duration_seconds != null && s.duration_seconds > 0) {
        return formatSecondsCompact(s.duration_seconds);
      }
      return '✓';
    });

    result.push({
      sessionId: session.id,
      sessionDate: session.session_date,
      maxWeightKg,
      summaryLabel: parts.join(' · '),
      sets,
    });
  }

  return result;
}

/**
 * Erstellt aus einem Trainingsplan einen vorbefüllten Live-Workout-Draft
 * inkl. Referenz-Gewichten vom letzten Training (oder dem im Plan eingestellten Startgewicht).
 */
export function createDraftFromPlan(
  plan: TrainingPlan,
  sessions: WorkoutSession[],
  allSetLogs: WorkoutSetLog[],
): ActiveWorkoutDraft {
  const ordered = [...plan.exercises].sort((a, b) => a.sort_order - b.sort_order);

  return {
    planId: plan.id,
    planTitle: plan.title,
    location: plan.location,
    availableEquipment: plan.available_equipment,
    metValue: plan.default_met,
    playlistId: plan.playlist_id,
    externalMusicUrl: plan.external_music_url,
    startedAtIso: new Date().toISOString(),
    exercises: ordered.map((ex, exIdx) => {
      const last = getLastExercisePerformance(ex.exercise_key, sessions, allSetLogs);
      const sets: ActiveWorkoutSetDraft[] = Array.from({ length: Math.max(1, ex.target_sets) }).map(
        (_, setIdx) => {
          const prevSet = last?.sets[setIdx] ?? last?.sets[last.sets.length - 1] ?? null;
          const isDurationOnly =
            ex.tracking_type === 'duration' || ex.tracking_type === 'distance_duration';
          return {
            id: `set-${exIdx}-${setIdx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            setNumber: setIdx + 1,
            weightKg: !isDurationOnly
              ? (prevSet?.weight_kg ?? ex.target_weight_kg ?? null)
              : null,
            reps:
              ex.tracking_type === 'weight_reps' || ex.tracking_type === 'bodyweight_reps'
                ? (prevSet?.reps ?? ex.target_reps_min ?? 10)
                : null,
            durationSeconds:
              ex.tracking_type === 'duration' || ex.tracking_type === 'distance_duration'
                ? (prevSet?.duration_seconds ?? ex.target_duration_seconds ?? 45)
                : null,
            distanceKm:
              ex.tracking_type === 'distance_duration' ? (prevSet?.distance_km ?? null) : null,
            isWarmup: false,
            completed: false,
            loggedVia: 'touch',
            notes: '',
          };
        },
      );

      return {
        id: `ex-${exIdx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        exerciseKey: ex.exercise_key,
        exerciseName: ex.exercise_name,
        muscleGroup: ex.muscle_group,
        equipment: ex.equipment,
        trackingType: ex.tracking_type,
        targetRepsMin: ex.target_reps_min,
        targetRepsMax: ex.target_reps_max,
        targetDurationSeconds: ex.target_duration_seconds,
        restSeconds: ex.rest_seconds,
        notes: ex.notes ?? '',
        sets,
      };
    }),
  };
}

export function extractYouTubeVideoId(urlOrId: string): string | null {
  const trimmed = urlOrId.trim();
  if (!trimmed) return null;
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;

  try {
    const parsed = new URL(/^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`);
    const host = parsed.hostname.toLowerCase();
    let videoId: string | null = null;
    if (host.includes('youtu.be')) {
      videoId = parsed.pathname.replace(/^\//, '').split('/')[0] || null;
    } else if (host.includes('youtube.com') || host.includes('youtube-nocookie.com')) {
      if (parsed.pathname === '/watch') {
        videoId = parsed.searchParams.get('v');
      } else if (parsed.pathname.startsWith('/shorts/')) {
        videoId = parsed.pathname.split('/')[2] || null;
      } else if (parsed.pathname.startsWith('/embed/')) {
        videoId = parsed.pathname.split('/')[2] || null;
      } else if (parsed.pathname.startsWith('/live/')) {
        videoId = parsed.pathname.split('/')[2] || null;
      }
    }
    if (videoId && /^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return videoId;
    }
  } catch {
    return null;
  }
  return null;
}

export function buildYouTubeEmbedUrl(
  videoId: string,
  startSeconds = 0,
  options?: { autoplay?: boolean; mute?: boolean; loop?: boolean },
): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
    playsinline: '1',
  });
  if (startSeconds > 0) {
    params.set('start', String(Math.floor(startSeconds)));
  }
  if (options?.autoplay) {
    params.set('autoplay', '1');
  }
  if (options?.mute) {
    params.set('mute', '1');
  }
  if (options?.loop) {
    params.set('loop', '1');
    params.set('playlist', videoId);
  }
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function buildYouTubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query.trim())}`;
}

export function formatKgCompact(val: number): string {
  return Number.isInteger(val) ? String(val) : val.toFixed(1).replace('.', ',');
}

export function formatSecondsCompact(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs} Sek.`;
  if (secs === 0) return `${mins} Min.`;
  return `${mins}:${String(secs).padStart(2, '0')} Min.`;
}

export function formatClockTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

/**
 * Erzeugt einen angenehmen kurzen Signalton über die Web Audio API (0 €, offline)
 * sobald der Pausen-Timer abläuft.
 */
export function playRestFinishedBeep(): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    [0, 0.22, 0.44].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 2 ? 980 : 740, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.exponentialRampToValueAtTime(0.18, now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + offset);
      osc.stop(now + offset + 0.17);
    });

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 900);
  } catch {
    // Ignorieren, falls Browser Audio ohne Interaktion blockiert
  }

  try {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate([150, 80, 150]);
    }
  } catch {
    // Vibration nicht unterstützt
  }
}
