import { memo, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Clock,
  Flame,
  Info,
  Loader2,
  Mic,
  MicOff,
  Minus,
  Pause,
  Pin,
  Play,
  Plus,
  RefreshCw,
  Repeat,
  Smartphone,
  Sparkles,
  Square,
  Timer,
  Trash2,
  Trophy,
  Video,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  EQUIPMENT_META,
  MUSCLE_GROUP_META,
  findAlternativeExercises,
  searchExerciseCatalog,
} from '../lib/exerciseLibrary';
import {
  buildYouTubeEmbedUrl,
  calculateWorkoutCaloriesKcal,
  detectNewPersonalRecords,
  extractYouTubeVideoId,
  formatClockTimer,
  formatKgCompact,
  getLastExercisePerformance,
  getRecentExerciseHistory,
  playRestFinishedBeep,
  summarizeWorkoutSetDrafts,
} from '../lib/training';
import { formatGermanDateShort } from '../lib/schedule';
import { formatPhase4Error } from '../lib/trainingApi';
import {
  parseLiveVoiceRepCounter,
  parseVoiceSetDictation,
} from '../lib/trainingVoiceParser';
import { useVoiceInput } from '../hooks/useVoiceInput';
import type { MotivationLink } from '../types/motivation';
import type {
  ActiveWorkoutDraft,
  ActiveWorkoutExerciseDraft,
  ActiveWorkoutSetDraft,
  ExerciseCatalogItem,
  ExercisePersonalRecord,
  NewTrainingExerciseRecord,
  WorkoutPlaylist,
  WorkoutSession,
  WorkoutSetLog,
} from '../types/training';
import { ExerciseIllustration } from './ExerciseIllustration';
import { ExerciseVideoModal } from './ExerciseVideoModal';
import { YouTubeMusicPlayerBar } from './YouTubeMusicPlayerBar';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  readonly results: {
    readonly length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getSpeechCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

/**
 * Isolierte Stoppuhr + Live-Kalorienanzeige:
 * Verhindert, dass die komplette 1.700-Zeilen-Workout-Ansicht jede Sekunde neu rendert,
 * und pausiert das Intervall automatisch, sobald die App auf dem Smartphone im Hintergrund liegt.
 */
const WorkoutElapsedStats = memo(function WorkoutElapsedStats({
  startedAtIso,
  metValue,
  bodyWeightKg,
}: {
  startedAtIso: string;
  metValue: number;
  bodyWeightKg: number;
}) {
  const startedAtMs = useMemo(() => new Date(startedAtIso).getTime(), [startedAtIso]);
  const [elapsedSeconds, setElapsedSeconds] = useState(() =>
    Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)),
  );

  useEffect(() => {
    const sync = () => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startedAtMs) / 1000)));
    };
    sync();

    let timerId: number | null = null;
    const startInterval = () => {
      if (timerId != null || document.hidden) return;
      timerId = window.setInterval(sync, 1000);
    };
    const stopInterval = () => {
      if (timerId != null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };
    const handleVisibility = () => {
      if (document.hidden) {
        stopInterval();
      } else {
        sync();
        startInterval();
      }
    };

    startInterval();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      stopInterval();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [startedAtMs]);

  const liveMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
  const liveCaloriesKcal = calculateWorkoutCaloriesKcal(liveMinutes, metValue, bodyWeightKg);

  return (
    <>
      <span className="inline-flex items-center gap-1 font-mono font-bold text-slate-900 dark:text-white">
        <Clock className="h-3.5 w-3.5 text-emerald-600" />
        {formatClockTimer(elapsedSeconds)}
      </span>
      <span className="inline-flex items-center gap-1 font-semibold text-orange-600 dark:text-orange-400">
        <Flame className="h-3.5 w-3.5" />~{liveCaloriesKcal} kcal
      </span>
    </>
  );
});

/**
 * Isolierter, zeitstempelbasierter Pausen-Timer:
 * Rendert nur die Pausen-Leiste selbst statt der gesamten Workout-Liste
 * und zählt auch nach Smartphone-Standby exakt weiter.
 */
const WorkoutRestTimerBar = memo(function WorkoutRestTimerBar({
  trigger,
}: {
  trigger: { id: number; seconds: number } | null;
}) {
  const [restTotalSeconds, setRestTotalSeconds] = useState(90);
  const [restSecondsLeft, setRestSecondsLeft] = useState(0);
  const [restRunning, setRestRunning] = useState(false);
  const endsAtMsRef = useRef<number | null>(null);

  useEffect(() => {
    if (!trigger) return;
    const safe = Math.max(10, Math.round(trigger.seconds));
    setRestTotalSeconds(safe);
    setRestSecondsLeft(safe);
    endsAtMsRef.current = Date.now() + safe * 1000;
    setRestRunning(true);
  }, [trigger]);

  useEffect(() => {
    if (!restRunning) return;
    if (endsAtMsRef.current == null) {
      endsAtMsRef.current = Date.now() + restSecondsLeft * 1000;
    }

    const tick = () => {
      if (endsAtMsRef.current == null) return;
      const remaining = Math.ceil((endsAtMsRef.current - Date.now()) / 1000);
      if (remaining <= 0) {
        endsAtMsRef.current = null;
        setRestRunning(false);
        setRestSecondsLeft(0);
        playRestFinishedBeep();
      } else {
        setRestSecondsLeft(remaining);
      }
    };

    let timerId: number | null = null;
    const startInterval = () => {
      if (timerId != null || document.hidden) return;
      timerId = window.setInterval(tick, 1000);
    };
    const stopInterval = () => {
      if (timerId != null) {
        window.clearInterval(timerId);
        timerId = null;
      }
    };
    const handleVisibility = () => {
      if (document.hidden) {
        stopInterval();
      } else {
        tick();
        startInterval();
      }
    };

    startInterval();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      stopInterval();
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [restRunning]);

  if (!restRunning && restSecondsLeft <= 0) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-emerald-600 px-3.5 py-2.5 text-white shadow-xs">
      <div className="flex items-center gap-2.5">
        <Timer className="h-5 w-5" />
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-emerald-100">
            Satzpause läuft
          </p>
          <p className="font-mono text-xl font-black leading-none">
            {formatClockTimer(restSecondsLeft)}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            setRestSecondsLeft((s) => {
              const next = Math.max(5, s - 15);
              if (restRunning) endsAtMsRef.current = Date.now() + next * 1000;
              return next;
            });
          }}
          className="rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-bold hover:bg-white/25"
        >
          −15s
        </button>
        <button
          type="button"
          onClick={() => {
            setRestSecondsLeft((s) => {
              const next = s + 15;
              if (restRunning) endsAtMsRef.current = Date.now() + next * 1000;
              setRestTotalSeconds((t) => Math.max(t, next));
              return next;
            });
          }}
          className="rounded-xl bg-white/15 px-2.5 py-1.5 text-xs font-bold hover:bg-white/25"
        >
          +15s
        </button>
        <button
          type="button"
          onClick={() => {
            setRestRunning((running) => {
              if (running) {
                endsAtMsRef.current = null;
                return false;
              }
              endsAtMsRef.current = Date.now() + restSecondsLeft * 1000;
              return true;
            });
          }}
          className="rounded-xl bg-white/15 p-1.5 hover:bg-white/25"
          title={restRunning ? 'Pause anhalten' : 'Weiterlaufen'}
        >
          {restRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => {
            endsAtMsRef.current = null;
            setRestRunning(false);
            setRestSecondsLeft(0);
          }}
          className="rounded-xl bg-white px-3 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
        >
          Weiter
        </button>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/25">
        <div
          className="h-full bg-white transition-all duration-500"
          style={{
            width: `${Math.min(100, Math.max(0, (restSecondsLeft / Math.max(1, restTotalSeconds)) * 100))}%`,
          }}
        />
      </div>
    </div>
  );
});

export interface FinishWorkoutSubmission {
  draft: ActiveWorkoutDraft;
  durationMinutes: number;
  metValue: number;
  caloriesBurnedKcal: number;
  feelingRating: number | null;
  notes: string;
  addToDailyScheduleCalories: boolean;
  syncToGoogleCalendar: boolean;
}

interface LiveWorkoutViewProps {
  draft: ActiveWorkoutDraft;
  bodyWeightKg: number;
  catalog: ExerciseCatalogItem[];
  sessions: WorkoutSession[];
  allSetLogs: WorkoutSetLog[];
  personalRecords: ExercisePersonalRecord[];
  playlists: WorkoutPlaylist[];
  motivationLinks: MotivationLink[];
  googleCalendarConnected: boolean;
  onChangeDraft: (next: ActiveWorkoutDraft) => void;
  onCancelWorkout: () => void;
  onFinishWorkout: (submission: FinishWorkoutSubmission) => Promise<void>;
  onSaveExerciseOverride: (
    payload: NewTrainingExerciseRecord,
    existingId?: string | null,
  ) => Promise<unknown>;
  onUpdateTrackVolume: (playlist: WorkoutPlaylist, trackId: string, volumePct: number) => void;
  onUpdateMasterVolume: (playlist: WorkoutPlaylist, masterVolume: number) => void;
  showPlaylists?: boolean;
  showVoiceCounter?: boolean;
}

export function LiveWorkoutView({
  draft,
  bodyWeightKg,
  catalog,
  sessions,
  allSetLogs,
  personalRecords,
  playlists,
  motivationLinks,
  googleCalendarConnected,
  onChangeDraft,
  onCancelWorkout,
  onFinishWorkout,
  onSaveExerciseOverride,
  onUpdateTrackVolume,
  onUpdateMasterVolume,
  showPlaylists = true,
  showVoiceCounter = true,
}: LiveWorkoutViewProps) {
  const [restTrigger, setRestTrigger] = useState<{ id: number; seconds: number } | null>(null);

  const [wakeLockActive, setWakeLockActive] = useState(false);
  const wakeLockRef = useRef<{ release: () => Promise<void> } | null>(null);

  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(
    draft.playlistId ?? playlists[0]?.id ?? null,
  );
  const [videoModalExercise, setVideoModalExercise] = useState<{
    exerciseId: string;
    catalogItem: ExerciseCatalogItem;
  } | null>(null);
  const [parallelVideo, setParallelVideo] = useState<{
    exerciseId: string;
    exerciseName: string;
    videoId: string;
    creator: string | null;
    startSeconds: number;
    muted: boolean;
    loop: boolean;
    pinned: boolean;
  } | null>(null);
  const [swapExerciseId, setSwapExerciseId] = useState<string | null>(null);
  const [historyOpenExerciseId, setHistoryOpenExerciseId] = useState<string | null>(null);
  const [confirmCancelWorkout, setConfirmCancelWorkout] = useState(false);
  const [showAddExercisePicker, setShowAddExercisePicker] = useState(false);
  const [addExerciseQuery, setAddExerciseQuery] = useState('');

  // --- Live Sprach-Zähler ("eins, zwei, drei ... Schluss" -> Pause startet!) ---
  const [voiceCountTarget, setVoiceCountTarget] = useState<{
    exerciseId: string;
    setId: string;
  } | null>(null);
  const [liveCountReps, setLiveCountReps] = useState<number>(0);
  const [liveCountWeight, setLiveCountWeight] = useState<number | null>(null);
  const [liveCountTranscript, setLiveCountTranscript] = useState<string>('');
  const [voiceCountError, setVoiceCountError] = useState<string | null>(null);
  const voiceCountActiveRef = useRef(false);
  const voiceRecognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const voiceTargetRef = useRef<{ exerciseId: string; setId: string } | null>(null);
  const draftRef = useRef(draft);
  draftRef.current = draft;

  // --- Kurzes Nach-Satz-Diktat ("10 mit 62,5 Kilo") ---
  const [dictationTarget, setDictationTarget] = useState<{
    exerciseId: string;
    setId: string;
  } | null>(null);

  const dictationVoice = useVoiceInput(
    (transcript) => {
      if (!dictationTarget) return;
      const parsed = parseVoiceSetDictation(transcript);
      const { exerciseId, setId } = dictationTarget;
      const exercise = draftRef.current.exercises.find((e) => e.id === exerciseId);
      if (!exercise) return;

      updateSet(
        exerciseId,
        setId,
        {
          weightKg: parsed.weightKg ?? undefined,
          reps: parsed.reps ?? undefined,
          durationSeconds: parsed.durationSeconds ?? undefined,
          completed: true,
          loggedVia: 'voice_dictation',
        },
        true,
        exercise.restSeconds,
      );
      setDictationTarget(null);
    },
    { continuous: false, interimResults: true },
  );

  // Abschluss-Dialog
  const [showFinishModal, setShowFinishModal] = useState(false);
  const [finishDurationMin, setFinishDurationMin] = useState(30);
  const [finishCaloriesKcal, setFinishCaloriesKcal] = useState(0);
  const [finishFeeling, setFinishFeeling] = useState<number | null>(4);
  const [finishNotes, setFinishNotes] = useState('');
  const [addToScheduleCalories, setAddToScheduleCalories] = useState(true);
  const [syncGoogle, setSyncGoogle] = useState(googleCalendarConnected);
  const [savingFinish, setSavingFinish] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  const catalogByKey = useMemo(() => new Map(catalog.map((c) => [c.key, c])), [catalog]);

  // Screen Wake Lock (hält Handy-Display nur im Vordergrund wach, gibt im Hintergrund sauber frei!)
  useEffect(() => {
    let active = true;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> };
    };

    const requestLock = () => {
      if (!active || document.hidden || !nav.wakeLock || wakeLockRef.current) return;
      nav.wakeLock
        .request('screen')
        .then((sentinel) => {
          if (!active || document.hidden) {
            sentinel.release().catch(() => {});
            return;
          }
          wakeLockRef.current = sentinel;
          setWakeLockActive(true);
        })
        .catch(() => {
          setWakeLockActive(false);
        });
    };

    const releaseLock = () => {
      const current = wakeLockRef.current;
      wakeLockRef.current = null;
      if (current) {
        current.release().catch(() => {});
      }
      setWakeLockActive(false);
    };

    const handleVisibility = () => {
      if (document.hidden) {
        releaseLock();
      } else {
        requestLock();
      }
    };

    requestLock();
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      document.removeEventListener('visibilitychange', handleVisibility);
      releaseLock();
    };
  }, []);

  // Aufräumen für Sprach-Zähler
  useEffect(() => {
    return () => {
      voiceCountActiveRef.current = false;
      voiceRecognitionRef.current?.abort();
    };
  }, []);

  const allSetsFlat = useMemo(
    () => draft.exercises.flatMap((ex) => ex.sets),
    [draft.exercises],
  );
  const liveTotals = useMemo(() => summarizeWorkoutSetDrafts(allSetsFlat), [allSetsFlat]);
  const newPrsPreview = useMemo(
    () => detectNewPersonalRecords(draft, personalRecords),
    [draft, personalRecords],
  );

  function startRestTimer(seconds: number) {
    const safe = Math.max(10, Math.round(seconds));
    setRestTrigger({ id: Date.now(), seconds: safe });
  }

  function updateSet(
    exerciseId: string,
    setId: string,
    patch: Partial<ActiveWorkoutSetDraft>,
    triggerRestIfCompleted = false,
    restSeconds = 90,
  ) {
    const nextExercises = draftRef.current.exercises.map((ex) => {
      if (ex.id !== exerciseId) return ex;
      return {
        ...ex,
        sets: ex.sets.map((s) => {
          if (s.id !== setId) return s;
          return {
            ...s,
            ...Object.fromEntries(
              Object.entries(patch).filter(([, value]) => value !== undefined),
            ),
          };
        }),
      };
    });
    onChangeDraft({ ...draftRef.current, exercises: nextExercises });
    if (triggerRestIfCompleted && patch.completed) {
      startRestTimer(restSeconds);
    }
  }

  function stopLiveVoiceCounting(commitCurrentValues = false) {
    const target = voiceTargetRef.current;
    voiceCountActiveRef.current = false;
    try {
      voiceRecognitionRef.current?.stop();
    } catch {
      // ignore
    }
    voiceRecognitionRef.current = null;

    if (commitCurrentValues && target) {
      const ex = draftRef.current.exercises.find((e) => e.id === target.exerciseId);
      if (ex) {
        updateSet(
          target.exerciseId,
          target.setId,
          {
            reps: liveCountReps > 0 ? liveCountReps : undefined,
            weightKg: liveCountWeight ?? undefined,
            completed: true,
            loggedVia: 'voice_count',
          },
          true,
          ex.restSeconds,
        );
      }
    }

    voiceTargetRef.current = null;
    setVoiceCountTarget(null);
  }

  function startLiveVoiceCounting(exercise: ActiveWorkoutExerciseDraft, setDraft: ActiveWorkoutSetDraft) {
    const Ctor = getSpeechCtor();
    if (!Ctor) {
      setVoiceCountError(
        'Sprach-Zähler wird von diesem Browser leider nicht unterstützt (Chrome / Edge empfohlen).',
      );
      return;
    }

    // Falls bereits aktiv, erst sauber beenden
    if (voiceCountActiveRef.current) {
      stopLiveVoiceCounting(false);
    }

    setVoiceCountError(null);
    setLiveCountReps(0);
    setLiveCountWeight(setDraft.weightKg);
    setLiveCountTranscript('');

    const target = { exerciseId: exercise.id, setId: setDraft.id };
    voiceTargetRef.current = target;
    setVoiceCountTarget(target);
    voiceCountActiveRef.current = true;

    let highestRepsSoFar = 0;
    let detectedWeightSoFar: number | null = setDraft.weightKg;

    const launchRecognition = () => {
      if (!voiceCountActiveRef.current) return;
      const rec = new Ctor();
      rec.lang = 'de-DE';
      rec.continuous = true;
      rec.interimResults = true;

      rec.onresult = (event) => {
        if (!voiceCountActiveRef.current) return;
        const chunks: string[] = [];
        for (let i = 0; i < event.results.length; i++) {
          const text = event.results[i]?.[0]?.transcript?.trim();
          if (text) chunks.push(text);
        }
        const combined = chunks.join(' ').trim();
        setLiveCountTranscript(combined);

        const parsed = parseLiveVoiceRepCounter(combined);
        if (parsed.weightKg != null) {
          detectedWeightSoFar = parsed.weightKg;
          setLiveCountWeight(parsed.weightKg);
        }
        if (parsed.reps != null && parsed.reps >= highestRepsSoFar) {
          highestRepsSoFar = parsed.reps;
          setLiveCountReps(parsed.reps);
        }

        if (parsed.shouldFinishSet) {
          // "Schluss" / "Fertig" / "Pause" erkannt -> Satz abschließen & Pause starten!
          voiceCountActiveRef.current = false;
          try {
            rec.stop();
          } catch {
            // ignore
          }
          voiceRecognitionRef.current = null;
          voiceTargetRef.current = null;
          setVoiceCountTarget(null);

          updateSet(
            exercise.id,
            setDraft.id,
            {
              reps: highestRepsSoFar > 0 ? highestRepsSoFar : (setDraft.reps ?? 1),
              weightKg: detectedWeightSoFar ?? setDraft.weightKg,
              completed: true,
              loggedVia: 'voice_count',
            },
            true,
            exercise.restSeconds,
          );
        }
      };

      rec.onerror = (ev) => {
        if (ev.error === 'not-allowed') {
          setVoiceCountError('Mikrofonzugriff wurde blockiert – bitte im Browser erlauben.');
          voiceCountActiveRef.current = false;
          setVoiceCountTarget(null);
        }
      };

      rec.onend = () => {
        // Auf Android Chrome endet continuous nach einigen Sekunden Stille -> nahtlos neu starten!
        if (voiceCountActiveRef.current) {
          setTimeout(() => {
            if (voiceCountActiveRef.current) {
              launchRecognition();
            }
          }, 180);
        }
      };

      voiceRecognitionRef.current = rec;
      try {
        rec.start();
      } catch {
        setVoiceCountError('Sprach-Zähler konnte nicht gestartet werden.');
        voiceCountActiveRef.current = false;
        setVoiceCountTarget(null);
      }
    };

    launchRecognition();
  }

  function addSetToExercise(exerciseId: string) {
    const nextExercises = draft.exercises.map((ex) => {
      if (ex.id !== exerciseId) return ex;
      const last = ex.sets[ex.sets.length - 1];
      const nextSet: ActiveWorkoutSetDraft = {
        id: `set-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        setNumber: ex.sets.length + 1,
        weightKg: last?.weightKg ?? null,
        reps: last?.reps ?? ex.targetRepsMin ?? 10,
        durationSeconds: last?.durationSeconds ?? ex.targetDurationSeconds ?? null,
        distanceKm: last?.distanceKm ?? null,
        isWarmup: false,
        completed: false,
        loggedVia: 'touch',
        notes: '',
      };
      return { ...ex, sets: [...ex.sets, nextSet] };
    });
    onChangeDraft({ ...draft, exercises: nextExercises });
  }

  function removeSetFromExercise(exerciseId: string, setId: string) {
    const nextExercises = draft.exercises.map((ex) => {
      if (ex.id !== exerciseId) return ex;
      const filtered = ex.sets
        .filter((s) => s.id !== setId)
        .map((s, idx) => ({ ...s, setNumber: idx + 1 }));
      return { ...ex, sets: filtered };
    });
    onChangeDraft({ ...draft, exercises: nextExercises });
  }

  function removeExerciseFromWorkout(exerciseId: string) {
    if (voiceCountTarget?.exerciseId === exerciseId) {
      stopLiveVoiceCounting(false);
    }
    onChangeDraft({
      ...draft,
      exercises: draft.exercises.filter((ex) => ex.id !== exerciseId),
    });
  }

  function swapExerciseInWorkout(exerciseId: string, replacement: ExerciseCatalogItem) {
    const last = getLastExercisePerformance(replacement.key, sessions, allSetLogs);
    const nextExercises = draft.exercises.map((ex) => {
      if (ex.id !== exerciseId) return ex;
      return {
        ...ex,
        exerciseKey: replacement.key,
        exerciseName: replacement.name,
        muscleGroup: replacement.muscle_group,
        equipment: replacement.equipment,
        trackingType: replacement.tracking_type,
        restSeconds: replacement.default_rest_seconds,
        sets: ex.sets.map((s, idx) => {
          const prevSet = last?.sets[idx] ?? last?.sets[last.sets.length - 1] ?? null;
          return {
            ...s,
            weightKg:
              replacement.tracking_type === 'weight_reps'
                ? (prevSet?.weight_kg ?? null)
                : null,
            reps:
              replacement.tracking_type === 'weight_reps' ||
              replacement.tracking_type === 'bodyweight_reps'
                ? (prevSet?.reps ?? replacement.default_reps_min ?? 10)
                : null,
            durationSeconds:
              replacement.tracking_type === 'duration' ||
              replacement.tracking_type === 'distance_duration'
                ? (prevSet?.duration_seconds ?? replacement.default_duration_seconds ?? 45)
                : null,
          };
        }),
      };
    });
    onChangeDraft({ ...draft, exercises: nextExercises });
    setSwapExerciseId(null);
  }

  function addSpontaneousExercise(item: ExerciseCatalogItem) {
    const last = getLastExercisePerformance(item.key, sessions, allSetLogs);
    const sets: ActiveWorkoutSetDraft[] = Array.from({ length: 3 }).map((_, idx) => {
      const prevSet = last?.sets[idx] ?? last?.sets[last.sets.length - 1] ?? null;
      return {
        id: `set-spont-${idx}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        setNumber: idx + 1,
        weightKg: item.tracking_type === 'weight_reps' ? (prevSet?.weight_kg ?? null) : null,
        reps:
          item.tracking_type === 'weight_reps' || item.tracking_type === 'bodyweight_reps'
            ? (prevSet?.reps ?? item.default_reps_min ?? 10)
            : null,
        durationSeconds:
          item.tracking_type === 'duration' || item.tracking_type === 'distance_duration'
            ? (prevSet?.duration_seconds ?? item.default_duration_seconds ?? 45)
            : null,
        distanceKm: null,
        isWarmup: false,
        completed: false,
        loggedVia: 'touch',
        notes: '',
      };
    });

    onChangeDraft({
      ...draft,
      exercises: [
        ...draft.exercises,
        {
          id: `ex-spont-${Date.now()}`,
          exerciseKey: item.key,
          exerciseName: item.name,
          muscleGroup: item.muscle_group,
          equipment: item.equipment,
          trackingType: item.tracking_type,
          targetRepsMin: item.default_reps_min,
          targetRepsMax: item.default_reps_max,
          targetDurationSeconds: item.default_duration_seconds,
          restSeconds: item.default_rest_seconds,
          notes: item.notes ?? '',
          sets,
        },
      ],
    });
    setShowAddExercisePicker(false);
    setAddExerciseQuery('');
  }

  function openFinishDialog() {
    if (voiceCountActiveRef.current) {
      stopLiveVoiceCounting(false);
    }
    const elapsedSecNow = Math.max(
      0,
      Math.floor((Date.now() - new Date(draft.startedAtIso).getTime()) / 1000),
    );
    const mins = Math.max(5, Math.round(elapsedSecNow / 60));
    setFinishDurationMin(mins);
    setFinishCaloriesKcal(calculateWorkoutCaloriesKcal(mins, draft.metValue, bodyWeightKg));
    setFinishError(null);
    setShowFinishModal(true);
  }

  async function handleConfirmFinish() {
    setSavingFinish(true);
    setFinishError(null);
    try {
      await onFinishWorkout({
        draft,
        durationMinutes: Math.max(1, finishDurationMin),
        metValue: draft.metValue,
        caloriesBurnedKcal: Math.max(0, finishCaloriesKcal),
        feelingRating: finishFeeling,
        notes: finishNotes.trim(),
        addToDailyScheduleCalories: addToScheduleCalories,
        syncToGoogleCalendar: syncGoogle,
      });
      setShowFinishModal(false);
    } catch (err) {
      setFinishError(formatPhase4Error(err, 'Training konnte nicht gespeichert werden.'));
    } finally {
      setSavingFinish(false);
    }
  }

  const isAnyVoiceActive = Boolean(voiceCountTarget) || dictationVoice.isListening;

  const filteredSpontaneous = useMemo(
    () => searchExerciseCatalog(catalog, addExerciseQuery),
    [catalog, addExerciseQuery],
  );

  return (
    <div className="space-y-4">
      {/* Sticky Live-Kopfzeile (Timer, Live-Kalorien, Pause, Beenden) */}
      <div className="sticky top-[116px] z-20 space-y-2.5 rounded-3xl border border-emerald-200/90 bg-white/95 p-3.5 shadow-md backdrop-blur-md sm:p-4 dark:border-emerald-900/60 dark:bg-slate-900/95">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
              <h2 className="truncate text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                {draft.planTitle}
              </h2>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-2.5 text-xs text-slate-600 dark:text-slate-300">
              <WorkoutElapsedStats
                startedAtIso={draft.startedAtIso}
                metValue={draft.metValue}
                bodyWeightKg={bodyWeightKg}
              />
              <span>
                <strong>{liveTotals.totalSets}</strong> Sätze
                {liveTotals.totalVolumeKg > 0
                  ? ` · ${Math.round(liveTotals.totalVolumeKg).toLocaleString('de-DE')} kg`
                  : ''}
              </span>
              {wakeLockActive && (
                <span
                  className="hidden items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500 sm:inline-flex dark:bg-slate-800 dark:text-slate-400"
                  title="Handy-Display bleibt während des Trainings aktiv"
                >
                  <Smartphone className="h-3 w-3" /> Display wach
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2">
            {confirmCancelWorkout ? (
              <>
                <button
                  type="button"
                  onClick={() => {
                    stopLiveVoiceCounting(false);
                    onCancelWorkout();
                  }}
                  className="rounded-xl bg-rose-600 px-3 py-2 text-xs font-bold text-white hover:bg-rose-700"
                >
                  Verwerfen?
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmCancelWorkout(false)}
                  className="rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-500 dark:border-slate-700"
                >
                  Nein
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmCancelWorkout(true)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:border-slate-700 dark:text-slate-400"
              >
                Abbrechen
              </button>
            )}
            <button
              type="button"
              onClick={openFinishDialog}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
            >
              <Check className="h-4 w-4" />
              <span>Training beenden</span>
            </button>
          </div>
        </div>

        {/* Pausen-Timer-Leiste (isoliert -> keine Vollseiten-Rerenders!) */}
        <WorkoutRestTimerBar trigger={restTrigger} />

        {/* Live Sprach-Zähler-Banner (wenn aktiv!) */}
        {voiceCountTarget && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-rose-400 bg-rose-50 px-4 py-3 dark:border-rose-500/70 dark:bg-rose-950/40">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-600 text-white shadow-sm">
                <span className="font-mono text-2xl font-black">{liveCountReps}</span>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                  <Mic className="h-3.5 w-3.5 animate-pulse" />
                  Sprach-Zähler aktiv – zähle laut mit & sag „Schluss“ für die Pause!
                </p>
                <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-300">
                  {liveCountWeight != null
                    ? `Gewicht: ${formatKgCompact(liveCountWeight)} kg · `
                    : ''}
                  {liveCountTranscript ? `„${liveCountTranscript.slice(-65)}“` : 'Höre zu… (z. B. „60 Kilo, eins, zwei, drei … Schluss“)'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => stopLiveVoiceCounting(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Check className="h-4 w-4" />
                <span>Satz fertig & Pause</span>
              </button>
              <button
                type="button"
                onClick={() => stopLiveVoiceCounting(false)}
                className="rounded-xl border border-rose-300 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-800 dark:bg-slate-900 dark:text-rose-300"
              >
                <Square className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        )}

        {voiceCountError && (
          <p className="rounded-xl bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/40 dark:text-amber-300">
            {voiceCountError}
          </p>
        )}

        {/* Angepinnter Parallel-Video-Player (läuft oben mit, während man durch Sätze scrollt) */}
        {parallelVideo && parallelVideo.pinned && (
          <div className="overflow-hidden rounded-2xl border border-rose-200 bg-slate-950 text-white shadow-sm dark:border-rose-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-1.5 text-[11px]">
              <span className="truncate font-semibold">
                ▶ {parallelVideo.exerciseName}
                {parallelVideo.creator ? ` · ${parallelVideo.creator}` : ''}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() =>
                    setParallelVideo((v) => (v ? { ...v, muted: !v.muted } : null))
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                    parallelVideo.muted
                      ? 'bg-emerald-600 text-white'
                      : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                  }`}
                  title="Stumm schalten, damit deine Trainingsmusik weiterläuft"
                >
                  {parallelVideo.muted ? (
                    <VolumeX className="h-3 w-3" />
                  ) : (
                    <Volume2 className="h-3 w-3" />
                  )}
                  <span>{parallelVideo.muted ? 'Stumm (Musik an)' : 'Ton an'}</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParallelVideo((v) => (v ? { ...v, loop: !v.loop } : null))
                  }
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                    parallelVideo.loop
                      ? 'bg-amber-500 text-slate-950'
                      : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                  }`}
                  title="Endlosschleife an/aus"
                >
                  <Repeat className="h-3 w-3" />
                  <span>Loop</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setParallelVideo((v) => (v ? { ...v, pinned: false } : null))
                  }
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-slate-200 hover:bg-slate-700"
                  title="Zurück in die Übungskarte legen"
                >
                  <Pin className="h-3 w-3" />
                  <span>Inline</span>
                </button>
                <button
                  type="button"
                  onClick={() => setParallelVideo(null)}
                  className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-rose-600 hover:text-white"
                  title="Video schließen"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
            <div className="mx-auto aspect-video max-h-52 w-full bg-black">
              <iframe
                key={`${parallelVideo.videoId}-${parallelVideo.muted}-${parallelVideo.loop}-${parallelVideo.startSeconds}`}
                src={buildYouTubeEmbedUrl(parallelVideo.videoId, parallelVideo.startSeconds, {
                  autoplay: true,
                  mute: parallelVideo.muted,
                  loop: parallelVideo.loop,
                })}
                title={`Parallel-Video: ${parallelVideo.exerciseName}`}
                className="h-full w-full"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
          </div>
        )}
      </div>

      {/* Integrierter Trainings-Musik-Player (dreht bei Spracheingabe automatisch leise!) */}
      {showPlaylists && (
        <YouTubeMusicPlayerBar
          playlists={playlists}
          activePlaylistId={activePlaylistId}
          onSelectPlaylist={setActivePlaylistId}
          externalMusicUrl={draft.externalMusicUrl}
          isVoiceActive={isAnyVoiceActive}
          onUpdateTrackVolume={onUpdateTrackVolume}
          onUpdateMasterVolume={onUpdateMasterVolume}
          compact
        />
      )}

      {/* Übungs-Karten */}
      <div className="space-y-4">
        {draft.exercises.map((ex, exIdx) => {
          const catalogItem = catalogByKey.get(ex.exerciseKey);
          const savedVideoId = catalogItem?.video_url
            ? extractYouTubeVideoId(catalogItem.video_url)
            : null;
          const isParallelVideoThisExercise = parallelVideo?.exerciseId === ex.id;
          const recentDays = getRecentExerciseHistory(ex.exerciseKey, sessions, allSetLogs, 5);
          const lastDay = recentDays[0] ?? null;
          const nextOpenSet = ex.sets.find((s) => !s.completed) ?? ex.sets[ex.sets.length - 1];
          const isTimeBased =
            ex.trackingType === 'duration' || ex.trackingType === 'distance_duration';
          const isWeightBased = !isTimeBased;
          const todayMaxWeight = ex.sets.reduce(
            (max, s) => (s.weightKg != null && s.weightKg > max ? s.weightKg : max),
            0,
          );
          const weightDelta =
            lastDay?.maxWeightKg != null && todayMaxWeight > 0
              ? Math.round((todayMaxWeight - lastDay.maxWeightKg) * 10) / 10
              : null;
          const alternatives =
            swapExerciseId === ex.id
              ? findAlternativeExercises(
                  ex.exerciseKey,
                  ex.muscleGroup,
                  catalog,
                  draft.location,
                  draft.availableEquipment,
                )
              : [];

          const completedCount = ex.sets.filter((s) => s.completed).length;

          return (
            <div
              key={ex.id}
              className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
            >
              {/* Übungs-Header */}
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <ExerciseIllustration
                    illustrationKey={catalogItem?.illustration_key ?? 'full_body'}
                    muscleGroup={ex.muscleGroup}
                    size="sm"
                  />
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${MUSCLE_GROUP_META[ex.muscleGroup].badgeClass}`}
                      >
                        {MUSCLE_GROUP_META[ex.muscleGroup].shortLabel}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {EQUIPMENT_META[ex.equipment].shortLabel} · Pause {ex.restSeconds}s
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {completedCount}/{ex.sets.length} Sätze
                      </span>
                    </div>
                    <h3 className="mt-1 text-sm font-bold text-slate-900 sm:text-base dark:text-white">
                      {exIdx + 1}. {ex.exerciseName}
                    </h3>
                    {lastDay && (
                      <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-emerald-700 dark:text-emerald-400">
                          Letztes Mal ({formatGermanDateShort(lastDay.sessionDate)}):{' '}
                          <strong>{lastDay.summaryLabel}</strong>
                        </span>
                        {weightDelta !== null && (
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              weightDelta > 0
                                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                                : weightDelta < 0
                                  ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300'
                                  : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'
                            }`}
                          >
                            {weightDelta > 0
                              ? `↑ +${formatKgCompact(weightDelta)} kg`
                              : weightDelta < 0
                                ? `↓ ${formatKgCompact(weightDelta)} kg`
                                : '= Gleiches Gewicht'}
                          </span>
                        )}
                        {recentDays.length > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setHistoryOpenExerciseId((prev) => (prev === ex.id ? null : ex.id))
                            }
                            className="text-[11px] font-semibold text-sky-700 underline hover:text-sky-800 dark:text-sky-400"
                          >
                            {historyOpenExerciseId === ex.id
                              ? 'Verlauf ausblenden'
                              : `Vorherige Tage (${recentDays.length})`}
                          </button>
                        )}
                      </div>
                    )}
                    {historyOpenExerciseId === ex.id && recentDays.length > 0 && (
                      <div className="mt-2 space-y-1 rounded-xl border border-slate-200 bg-slate-50 p-2.5 text-[11px] dark:border-slate-700 dark:bg-slate-800/70">
                        {recentDays.map((day) => (
                          <div
                            key={day.sessionId}
                            className="flex items-center justify-between gap-3"
                          >
                            <span className="font-semibold text-slate-500 dark:text-slate-400">
                              {formatGermanDateShort(day.sessionDate)}
                            </span>
                            <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">
                              {day.summaryLabel}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                {/* Schnell-Aktionen: Parallel-Video, Video/Tipps, Alternative, Sprach-Zähler */}
                <div className="flex flex-wrap items-center gap-1.5">
                  {savedVideoId && (
                    <button
                      type="button"
                      onClick={() => {
                        if (isParallelVideoThisExercise) {
                          setParallelVideo(null);
                        } else {
                          setParallelVideo({
                            exerciseId: ex.id,
                            exerciseName: ex.exerciseName,
                            videoId: savedVideoId,
                            creator: catalogItem?.video_creator ?? null,
                            startSeconds: catalogItem?.video_start_seconds ?? 0,
                            muted: true, // Standardmäßig stumm, damit Trainingsmusik weiterläuft (1 Klick für Ton!)
                            loop: true,
                            pinned: false,
                          });
                        }
                      }}
                      className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold transition ${
                        isParallelVideoThisExercise
                          ? 'bg-rose-600 text-white shadow-xs'
                          : 'border border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300'
                      }`}
                      title="Ausführungsvideo direkt parallel zum Training laufen lassen"
                    >
                      <Video className="h-3.5 w-3.5" />
                      <span>{isParallelVideoThisExercise ? 'Video aus' : 'Video parallel'}</span>
                    </button>
                  )}

                  {catalogItem && (
                    <button
                      type="button"
                      onClick={() => setVideoModalExercise({ exerciseId: ex.id, catalogItem })}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-emerald-400 hover:bg-emerald-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    >
                      {catalogItem.video_url ? (
                        <Info className="h-3.5 w-3.5 text-emerald-600" />
                      ) : (
                        <Video className="h-3.5 w-3.5 text-rose-500" />
                      )}
                      <span>{catalogItem.video_url ? 'Tipps / Video ändern' : 'Video & Tipps'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setSwapExerciseId((prev) => (prev === ex.id ? null : ex.id))
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                    title="Gerät besetzt? Passende Alternative wählen"
                  >
                    <ArrowLeftRight className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">Alternative</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => removeExerciseFromWorkout(ex.id)}
                    className="inline-flex items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-1.5 text-rose-500 hover:bg-rose-50 dark:border-slate-700 dark:bg-slate-800 dark:hover:bg-rose-950/30"
                    title="Übung aus heutigem Workout entfernen"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>

                  {showVoiceCounter && nextOpenSet && !isTimeBased && (
                    <button
                      type="button"
                      onClick={() =>
                        voiceCountTarget?.exerciseId === ex.id
                          ? stopLiveVoiceCounting(true)
                          : startLiveVoiceCounting(ex, nextOpenSet)
                      }
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        voiceCountTarget?.exerciseId === ex.id
                          ? 'bg-rose-600 text-white'
                          : 'bg-slate-900 text-white hover:bg-slate-800 dark:bg-emerald-600 dark:hover:bg-emerald-700'
                      }`}
                      title="Satz starten, laut mitzählen und „Schluss“ sagen -> Pause startet automatisch"
                    >
                      {voiceCountTarget?.exerciseId === ex.id ? (
                        <MicOff className="h-3.5 w-3.5" />
                      ) : (
                        <Mic className="h-3.5 w-3.5" />
                      )}
                      <span>
                        {voiceCountTarget?.exerciseId === ex.id
                          ? 'Zählen beenden'
                          : 'Sprach-Zähler'}
                      </span>
                    </button>
                  )}
                </div>
              </div>

              {/* Kompakter 1-Zeilen-Technik-Tipp */}
              {catalogItem?.cues[0] && (
                <p className="mt-2 rounded-xl bg-slate-50 px-3 py-1.5 text-[11px] text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                  💡 <strong>Tipp:</strong> {catalogItem.cues[0]}
                </p>
              )}

              {/* Inline Parallel-Ausführungsvideo (läuft direkt neben deinen Sätzen!) */}
              {isParallelVideoThisExercise && parallelVideo && !parallelVideo.pinned && (
                <div className="mt-3 overflow-hidden rounded-2xl border border-rose-200 bg-slate-950 text-white shadow-xs dark:border-rose-900/60">
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-3 py-2 text-[11px]">
                    <span className="truncate font-semibold">
                      ▶ Ausführungsvideo läuft parallel
                      {parallelVideo.creator ? ` · ${parallelVideo.creator}` : ''}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setParallelVideo((v) => (v ? { ...v, muted: !v.muted } : null))
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                          parallelVideo.muted
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                        }`}
                        title="Stumm schalten, damit deine Trainingsmusik weiterläuft"
                      >
                        {parallelVideo.muted ? (
                          <VolumeX className="h-3 w-3" />
                        ) : (
                          <Volume2 className="h-3 w-3" />
                        )}
                        <span>{parallelVideo.muted ? 'Stumm (Musik an)' : 'Ton an'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setParallelVideo((v) => (v ? { ...v, loop: !v.loop } : null))
                        }
                        className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 font-semibold ${
                          parallelVideo.loop
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                        }`}
                        title="Endlosschleife an/aus"
                      >
                        <Repeat className="h-3 w-3" />
                        <span>Loop</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setParallelVideo((v) => (v ? { ...v, pinned: true } : null))
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-800 px-2 py-1 text-slate-200 hover:bg-slate-700"
                        title="Video oben anheften (bleibt beim Scrollen sichtbar)"
                      >
                        <Pin className="h-3 w-3" />
                        <span>Anpinnen</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setParallelVideo(null)}
                        className="rounded-lg bg-slate-800 p-1 text-slate-300 hover:bg-rose-600 hover:text-white"
                        title="Video schließen"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="aspect-video max-h-64 w-full bg-black">
                    <iframe
                      key={`${parallelVideo.videoId}-${parallelVideo.muted}-${parallelVideo.loop}-${parallelVideo.startSeconds}`}
                      src={buildYouTubeEmbedUrl(parallelVideo.videoId, parallelVideo.startSeconds, {
                        autoplay: true,
                        mute: parallelVideo.muted,
                        loop: parallelVideo.loop,
                      })}
                      title={`Parallel-Video: ${ex.exerciseName}`}
                      className="h-full w-full"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                    />
                  </div>
                </div>
              )}

              {/* Geräte-Alternative Drawer */}
              {swapExerciseId === ex.id && (
                <div className="mt-3 rounded-2xl border border-amber-200 bg-amber-50/70 p-3 dark:border-amber-900/50 dark:bg-amber-950/20">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-amber-900 dark:text-amber-300">
                      Gerät besetzt oder anderes Equipment? Passende Alternativen ({MUSCLE_GROUP_META[ex.muscleGroup].label}):
                    </p>
                    <button
                      type="button"
                      onClick={() => setSwapExerciseId(null)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                  {alternatives.length === 0 ? (
                    <p className="mt-1.5 text-xs text-slate-500">
                      Keine weitere Übung für diese Muskelgruppe & Ausrüstung im Katalog gefunden.
                    </p>
                  ) : (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {alternatives.map((alt) => (
                        <button
                          key={alt.key}
                          type="button"
                          onClick={() => swapExerciseInWorkout(ex.id, alt)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-slate-900 dark:text-slate-100"
                        >
                          <RefreshCw className="h-3 w-3 text-amber-600" />
                          <span>{alt.name}</span>
                          <span className="text-[10px] text-slate-400">
                            ({EQUIPMENT_META[alt.equipment].shortLabel})
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Satz-Liste (schlank, groß & einhändig bedienbar) */}
              <div className="mt-3 space-y-2">
                {ex.sets.map((s) => {
                  const isVoiceTarget =
                    voiceCountTarget?.exerciseId === ex.id && voiceCountTarget?.setId === s.id;
                  const isDictatingThis =
                    dictationVoice.isListening &&
                    dictationTarget?.exerciseId === ex.id &&
                    dictationTarget?.setId === s.id;

                  return (
                    <div
                      key={s.id}
                      className={`flex flex-wrap items-center gap-2 rounded-2xl border px-3 py-2 transition ${
                        isVoiceTarget
                          ? 'border-rose-400 bg-rose-50/70 dark:border-rose-500 dark:bg-rose-950/30'
                          : s.completed
                            ? 'border-emerald-300 bg-emerald-50/70 dark:border-emerald-800/80 dark:bg-emerald-950/30'
                            : 'border-slate-200 bg-slate-50/60 dark:border-slate-700/80 dark:bg-slate-800/40'
                      }`}
                    >
                      <span className="w-6 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
                        #{s.setNumber}
                      </span>

                      {/* Gewicht (kg) mit schnellen -2.5 / +2.5 Tasten */}
                      {isWeightBased && (
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateSet(ex.id, s.id, {
                                weightKg: Math.max(0, (s.weightKg ?? 0) - 2.5),
                              })
                            }
                            className="flex h-9 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            title="−2,5 kg"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <div className="relative">
                            <input
                              type="number"
                              step="0.5"
                              min={0}
                              max={500}
                              value={s.weightKg ?? ''}
                              placeholder="0"
                              onChange={(e) =>
                                updateSet(ex.id, s.id, {
                                  weightKg: e.target.value === '' ? null : Number(e.target.value),
                                })
                              }
                              className="h-9 w-20 rounded-xl border border-slate-200 bg-white px-2 pr-7 text-center text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <span className="pointer-events-none absolute right-2 top-2.5 text-[11px] font-medium text-slate-400">
                              kg
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              updateSet(ex.id, s.id, {
                                weightKg: (s.weightKg ?? 0) + 2.5,
                              })
                            }
                            className="flex h-9 w-8 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                            title="+2,5 kg"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      )}

                      {/* Wiederholungen oder Zeit */}
                      {isTimeBased ? (
                        <div className="relative">
                          <input
                            type="number"
                            min={5}
                            max={7200}
                            value={s.durationSeconds ?? ''}
                            placeholder="45"
                            onChange={(e) =>
                              updateSet(ex.id, s.id, {
                                durationSeconds:
                                  e.target.value === '' ? null : Number(e.target.value),
                              })
                            }
                            className="h-9 w-24 rounded-xl border border-slate-200 bg-white px-2 pr-9 text-center text-sm font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                          <span className="pointer-events-none absolute right-2 top-2.5 text-[11px] text-slate-400">
                            Sek.
                          </span>
                        </div>
                      ) : (
                        <div className="relative">
                          <input
                            type="number"
                            min={0}
                            max={200}
                            value={s.reps ?? ''}
                            placeholder={String(ex.targetRepsMin ?? 10)}
                            onChange={(e) =>
                              updateSet(ex.id, s.id, {
                                reps: e.target.value === '' ? null : Number(e.target.value),
                              })
                            }
                            className="h-9 w-20 rounded-xl border border-slate-200 bg-white px-2 pr-9 text-center text-sm font-bold text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                          />
                          <span className="pointer-events-none absolute right-1.5 top-2.5 text-[10px] font-medium text-slate-400">
                            Wdh
                          </span>
                        </div>
                      )}

                      <div className="ml-auto flex items-center gap-1.5">
                        {/* Kurzes Nach-Satz-Diktat ("10 mit 60 Kilo") */}
                        {showVoiceCounter && dictationVoice.isSupported && (
                          <button
                            type="button"
                            onClick={() => {
                              if (isDictatingThis) {
                                dictationVoice.stop();
                                setDictationTarget(null);
                              } else {
                                setDictationTarget({ exerciseId: ex.id, setId: s.id });
                                dictationVoice.start();
                              }
                            }}
                            className={`flex h-9 w-9 items-center justify-center rounded-xl border transition ${
                              isDictatingThis
                                ? 'border-rose-500 bg-rose-600 text-white'
                                : 'border-slate-200 bg-white text-slate-500 hover:text-emerald-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                            }`}
                            title="Satz kurz einsprechen (z. B. „10 mit 62,5 Kilo“)"
                          >
                            <Mic className="h-4 w-4" />
                          </button>
                        )}

                        {ex.sets.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeSetFromExercise(ex.id, s.id)}
                            className="flex h-9 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-500 dark:hover:bg-rose-950/30"
                            title="Satz entfernen"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {/* Großer 1-Tap Check-Button (startet Pausen-Timer!) */}
                        <button
                          type="button"
                          onClick={() =>
                            updateSet(
                              ex.id,
                              s.id,
                              { completed: !s.completed, loggedVia: 'touch' },
                              !s.completed,
                              ex.restSeconds,
                            )
                          }
                          className={`flex h-10 min-w-[44px] items-center justify-center rounded-xl px-3 font-bold transition ${
                            s.completed
                              ? 'bg-emerald-600 text-white shadow-xs hover:bg-emerald-700'
                              : 'border border-slate-300 bg-white text-slate-500 hover:border-emerald-500 hover:text-emerald-600 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                          title={s.completed ? 'Satz abgehakt' : 'Satz abhaken & Pause starten'}
                        >
                          <Check className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-2.5 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => addSetToExercise(ex.id)}
                  className="inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:text-emerald-400 dark:hover:bg-emerald-950/40"
                >
                  <Plus className="h-3.5 w-3.5" /> Satz hinzufügen
                </button>
                <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
                  <span>Pause:</span>
                  {[60, 90, 120].map((sec) => (
                    <button
                      key={sec}
                      type="button"
                      onClick={() => {
                        const nextExercises = draft.exercises.map((item) =>
                          item.id === ex.id ? { ...item, restSeconds: sec } : item,
                        );
                        onChangeDraft({ ...draft, exercises: nextExercises });
                      }}
                      className={`rounded-lg px-2 py-0.5 font-semibold ${
                        ex.restSeconds === sec
                          ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300'
                          : 'bg-slate-100 text-slate-500 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                    >
                      {sec}s
                    </button>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Spontan weitere Übung hinzufügen */}
      <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 p-4 dark:border-slate-700 dark:bg-slate-900/50">
        {!showAddExercisePicker ? (
          <button
            type="button"
            onClick={() => setShowAddExercisePicker(true)}
            className="flex w-full items-center justify-center gap-2 py-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 dark:text-emerald-400"
          >
            <Plus className="h-4 w-4" /> Spontan eine weitere Übung hinzufügen
          </button>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={addExerciseQuery}
                onChange={(e) => setAddExerciseQuery(e.target.value)}
                placeholder="Übung suchen..."
                className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
              <button
                type="button"
                onClick={() => setShowAddExercisePicker(false)}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs text-slate-500 dark:border-slate-700"
              >
                Schließen
              </button>
            </div>
            <div className="grid max-h-48 gap-2 overflow-y-auto sm:grid-cols-2">
              {filteredSpontaneous.slice(0, 12).map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => addSpontaneousExercise(item)}
                  className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 text-left text-xs font-semibold hover:border-emerald-400 dark:border-slate-700 dark:bg-slate-900"
                >
                  <span className="truncate">{item.name}</span>
                  <Plus className="h-4 w-4 shrink-0 text-emerald-600" />
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Ausführungs- & Influencer-Video-Modal */}
      {videoModalExercise && (
        <ExerciseVideoModal
          exercise={videoModalExercise.catalogItem}
          motivationLinks={motivationLinks}
          onClose={() => setVideoModalExercise(null)}
          onSaveExerciseOverride={onSaveExerciseOverride}
          onSaveAndPlayParallel={({ videoId, creator, startSeconds }) => {
            setParallelVideo({
              exerciseId: videoModalExercise.exerciseId,
              exerciseName: videoModalExercise.catalogItem.name,
              videoId,
              creator,
              startSeconds,
              muted: true,
              loop: true,
              pinned: false,
            });
          }}
        />
      )}

      {/* Workout abschließen & Kalorien in Phase 2 verbuchen */}
      {showFinishModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs">
          <div className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <Sparkles className="h-5 w-5 text-emerald-600" />
                Training abschließen
              </h3>
              <button
                type="button"
                onClick={() => setShowFinishModal(false)}
                className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Zusammenfassung */}
            <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <p className="text-[11px] text-slate-500">Sätze</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {liveTotals.totalSets}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <p className="text-[11px] text-slate-500">Wdh.</p>
                <p className="text-lg font-black text-slate-900 dark:text-white">
                  {liveTotals.totalReps}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/70">
                <p className="text-[11px] text-slate-500">Volumen</p>
                <p className="text-lg font-black text-emerald-700 dark:text-emerald-400">
                  {Math.round(liveTotals.totalVolumeKg).toLocaleString('de-DE')} kg
                </p>
              </div>
            </div>

            {newPrsPreview.length > 0 && (
              <div className="mt-3 rounded-2xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-700/60 dark:bg-amber-950/30">
                <p className="flex items-center gap-1.5 text-xs font-bold text-amber-900 dark:text-amber-300">
                  <Trophy className="h-4 w-4 text-amber-500" /> Neue Bestleistungen (PRs)!
                </p>
                <ul className="mt-1 space-y-0.5 text-xs text-amber-800 dark:text-amber-200">
                  {newPrsPreview.map((pr, idx) => (
                    <li key={idx}>
                      <strong>{pr.exerciseName}:</strong> {pr.detail}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="mt-4 grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Trainingsdauer (Min.)
                </label>
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={finishDurationMin}
                  onChange={(e) => {
                    const mins = Math.max(1, Number(e.target.value) || 1);
                    setFinishDurationMin(mins);
                    setFinishCaloriesKcal(
                      calculateWorkoutCaloriesKcal(mins, draft.metValue, bodyWeightKg),
                    );
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Verbrannte Netto-kcal (MET {draft.metValue})
                </label>
                <input
                  type="number"
                  min={0}
                  max={3000}
                  value={finishCaloriesKcal}
                  onChange={(e) => setFinishCaloriesKcal(Math.max(0, Number(e.target.value) || 0))}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-orange-600 dark:border-slate-700 dark:bg-slate-800 dark:text-orange-400"
                />
              </div>
            </div>

            {/* Gefühl 1–5 */}
            <div className="mt-3">
              <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Wie hat sich das Training angefühlt?
              </label>
              <div className="flex gap-2">
                {[
                  { val: 1, label: 'Zäh' },
                  { val: 2, label: 'Okay' },
                  { val: 3, label: 'Solide' },
                  { val: 4, label: 'Stark' },
                  { val: 5, label: 'Mega!' },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setFinishFeeling(opt.val)}
                    className={`flex-1 rounded-xl border py-1.5 text-xs font-semibold transition ${
                      finishFeeling === opt.val
                        ? 'border-emerald-500 bg-emerald-600 text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3">
              <input
                type="text"
                value={finishNotes}
                onChange={(e) => setFinishNotes(e.target.value)}
                placeholder="Kurze Trainings-Notiz (optional, z. B. Schulter top, nächstes Mal +2,5 kg)"
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              />
            </div>

            {/* Anbindung an Phase 2 (Dynamisches Tages-Kalorienziel) */}
            <div className="mt-3 space-y-2 rounded-2xl border border-emerald-200/80 bg-emerald-50/60 p-3 text-xs dark:border-emerald-900/50 dark:bg-emerald-950/25">
              <label className="flex cursor-pointer items-center gap-2 font-semibold text-emerald-900 dark:text-emerald-200">
                <input
                  type="checkbox"
                  checked={addToScheduleCalories}
                  onChange={(e) => setAddToScheduleCalories(e.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-600"
                />
                <span>
                  +{finishCaloriesKcal} kcal direkt fürs heutige dynamische Tagesziel (Phase 2) anrechnen
                </span>
              </label>

              {addToScheduleCalories && googleCalendarConnected && (
                <label className="flex cursor-pointer items-center gap-2 pl-6 text-slate-600 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={syncGoogle}
                    onChange={(e) => setSyncGoogle(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-emerald-600"
                  />
                  <span>Auch als Sport-Termin in Google Kalender eintragen</span>
                </label>
              )}
            </div>

            {finishError && (
              <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
                {finishError}
              </p>
            )}

            <div className="mt-4 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowFinishModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300"
              >
                Zurück
              </button>
              <button
                type="button"
                disabled={savingFinish}
                onClick={handleConfirmFinish}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {savingFinish ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                <span>Training speichern</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
