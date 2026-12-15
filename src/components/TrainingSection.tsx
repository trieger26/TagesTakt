import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  BookOpen,
  Calendar,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Home,
  Info,
  Loader2,
  Music2,
  Pencil,
  Play,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Trophy,
  Video,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  EQUIPMENT_META,
  EQUIPMENT_ORDER,
  LOCATION_META,
  MUSCLE_GROUP_META,
  MUSCLE_GROUP_ORDER,
  buildExerciseCatalog,
  buildStarterTrainingPlans,
  isExerciseCompatibleWithContext,
  searchExerciseCatalog,
} from '../lib/exerciseLibrary';
import {
  buildExerciseProgressSeries,
  calculateWorkoutCaloriesKcal,
  computeExercisePersonalRecords,
  createDraftFromPlan,
  formatKgCompact,
  formatSecondsCompact,
} from '../lib/training';
import { WEEKDAY_OPTIONS, formatGermanDateShort, getIsoWeekday } from '../lib/schedule';
import { getThemeConfig } from '../lib/themes';
import type { FeatureVisibilitySettings } from '../types/featureSettings';
import type { MotivationLink, MotivationThemeId } from '../types/motivation';
import type {
  ActiveWorkoutDraft,
  EquipmentType,
  ExerciseCatalogItem,
  ExerciseTrackingType,
  MuscleGroup,
  NewTrainingExerciseRecord,
  NewTrainingPlan,
  NewWorkoutPlaylist,
  TrainingExerciseRecord,
  TrainingLocation,
  TrainingPlan,
  WorkoutPlaylist,
  WorkoutSession,
  WorkoutSetLog,
} from '../types/training';
import { ExerciseIllustration } from './ExerciseIllustration';
import { ExerciseVideoModal } from './ExerciseVideoModal';
import { LiveWorkoutView, type FinishWorkoutSubmission } from './LiveWorkoutView';
import { PlanEditorModal } from './PlanEditorModal';
import { WorkoutPlaylistPanel } from './WorkoutPlaylistPanel';
import { YouTubeMusicPlayerBar } from './YouTubeMusicPlayerBar';

export type TrainingSubTab = 'workout' | 'plans' | 'exercises' | 'playlist' | 'history';

interface TrainingSectionProps {
  themeId: MotivationThemeId;
  todayDateKey: string;
  bodyWeightKg: number;
  exercises: TrainingExerciseRecord[];
  plans: TrainingPlan[];
  sessions: WorkoutSession[];
  setLogs: WorkoutSetLog[];
  playlists: WorkoutPlaylist[];
  motivationLinks: MotivationLink[];
  schemaMissing: boolean;
  googleCalendarConnected: boolean;
  activeWorkoutDraft: ActiveWorkoutDraft | null;
  onChangeActiveWorkoutDraft: (draft: ActiveWorkoutDraft | null) => void;
  onSaveExercise: (
    payload: NewTrainingExerciseRecord,
    existingId?: string | null,
  ) => Promise<TrainingExerciseRecord>;
  onDeleteExercise: (exerciseId: string) => Promise<void>;
  onSavePlan: (planData: NewTrainingPlan, existingId?: string | null) => Promise<void>;
  onDeletePlan: (planId: string) => Promise<void>;
  onFinishWorkout: (submission: FinishWorkoutSubmission) => Promise<void>;
  onDeleteWorkoutSession: (sessionId: string) => Promise<void>;
  onSavePlaylist: (
    data: NewWorkoutPlaylist,
    existingId?: string | null,
  ) => Promise<WorkoutPlaylist>;
  onDeletePlaylist: (playlistId: string) => Promise<void>;
  featureSettings?: FeatureVisibilitySettings;
}

export function TrainingSection({
  themeId,
  todayDateKey,
  bodyWeightKg,
  exercises,
  plans,
  sessions,
  setLogs,
  playlists,
  motivationLinks,
  schemaMissing,
  googleCalendarConnected,
  activeWorkoutDraft,
  onChangeActiveWorkoutDraft,
  onSaveExercise,
  onDeleteExercise,
  onSavePlan,
  onDeletePlan,
  onFinishWorkout,
  onDeleteWorkoutSession,
  onSavePlaylist,
  onDeletePlaylist,
  featureSettings,
}: TrainingSectionProps) {
  const themeCfg = getThemeConfig(themeId);
  const [subTab, setSubTab] = useState<TrainingSubTab>('workout');
  const showExercisesSubTab = featureSettings?.training_exercises ?? true;
  const showPlaylistSubTab = featureSettings?.training_playlists ?? true;
  const showHistorySubTab = featureSettings?.training_history ?? true;
  const showVoiceCounter = featureSettings?.training_voice_counter ?? true;

  useEffect(() => {
    if (
      (subTab === 'exercises' && !showExercisesSubTab) ||
      (subTab === 'playlist' && !showPlaylistSubTab) ||
      (subTab === 'history' && !showHistorySubTab)
    ) {
      setSubTab('workout');
    }
  }, [subTab, showExercisesSubTab, showPlaylistSubTab, showHistorySubTab]);

  // Kontext-Filter ("Wo trainierst du heute & was ist da?")
  const [preferredLocation, setPreferredLocation] = useState<TrainingLocation>('gym');
  const [preferredEquipment, setPreferredEquipment] = useState<EquipmentType[]>(
    LOCATION_META.gym.defaultEquipment,
  );
  const [showEquipmentFilter, setShowEquipmentFilter] = useState(false);

  // Modals & UI-Zustände
  const [editingPlan, setEditingPlan] = useState<TrainingPlan | null | 'new'>(null);
  const [videoModalExercise, setVideoModalExercise] = useState<ExerciseCatalogItem | null>(null);
  const [loadingStarters, setLoadingStarters] = useState(false);
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  async function runConfirmedDelete(key: string, action: () => Promise<void>) {
    setDeletingKey(key);
    try {
      await action();
    } finally {
      setDeletingKey(null);
      setConfirmDeleteKey(null);
    }
  }

  // Übungsbibliothek-Filter & neue eigene Übung
  const [libSearch, setLibSearch] = useState('');
  const [libMuscle, setLibMuscle] = useState<MuscleGroup | 'all'>('all');
  const [libOnlyMatchContext, setLibOnlyMatchContext] = useState(false);
  const [showNewExerciseForm, setShowNewExerciseForm] = useState(false);
  const [newExName, setNewExName] = useState('');
  const [newExMuscle, setNewExMuscle] = useState<MuscleGroup>('chest');
  const [newExEquip, setNewExEquip] = useState<EquipmentType>('machine');
  const [newExLoc, setNewExLoc] = useState<TrainingLocation>('gym');
  const [newExTrack, setNewExTrack] = useState<ExerciseTrackingType>('weight_reps');
  const [newExCue, setNewExCue] = useState('');
  const [savingCustomEx, setSavingCustomEx] = useState(false);

  // Playlist-Vorschau
  const [activePlaylistId, setActivePlaylistId] = useState<string | null>(
    playlists[0]?.id ?? null,
  );

  // Verlauf & Fortschritt
  const [expandedSessionId, setExpandedSessionId] = useState<string | null>(null);
  const [selectedProgressExerciseKey, setSelectedProgressExerciseKey] = useState<string>('');

  const catalog = useMemo(() => buildExerciseCatalog(exercises), [exercises]);
  const personalRecords = useMemo(
    () => computeExercisePersonalRecords(sessions, setLogs),
    [sessions, setLogs],
  );
  const todayIsoWeekday = getIsoWeekday(todayDateKey);

  // Für den Verlauf-Chart automatisch erste Übung mit Daten wählen
  const effectiveProgressKey =
    selectedProgressExerciseKey || personalRecords[0]?.exerciseKey || '';
  const progressSeries = useMemo(
    () =>
      effectiveProgressKey
        ? buildExerciseProgressSeries(effectiveProgressKey, sessions, setLogs)
        : [],
    [effectiveProgressKey, sessions, setLogs],
  );

  const activePlans = useMemo(() => plans.filter((p) => !p.is_archived), [plans]);

  const contextFilteredPlans = useMemo(() => {
    return activePlans.filter(
      (p) =>
        preferredLocation === 'both' ||
        p.location === 'both' ||
        p.location === preferredLocation,
    );
  }, [activePlans, preferredLocation]);

  const filteredCatalog = useMemo(() => {
    const basePool = catalog.filter((item) => {
      if (libMuscle !== 'all' && item.muscle_group !== libMuscle) return false;
      if (
        libOnlyMatchContext &&
        !isExerciseCompatibleWithContext(item, preferredLocation, preferredEquipment)
      ) {
        return false;
      }
      return true;
    });
    return searchExerciseCatalog(basePool, libSearch);
  }, [catalog, libSearch, libMuscle, libOnlyMatchContext, preferredLocation, preferredEquipment]);

  function handleLocationSelect(nextLoc: TrainingLocation) {
    setPreferredLocation(nextLoc);
    setPreferredEquipment(LOCATION_META[nextLoc].defaultEquipment);
  }

  function toggleEquipmentChip(eq: EquipmentType) {
    setPreferredEquipment((prev) =>
      prev.includes(eq) ? prev.filter((item) => item !== eq) : [...prev, eq],
    );
  }

  function handleStartPlan(plan: TrainingPlan) {
    const draft = createDraftFromPlan(plan, sessions, setLogs);
    onChangeActiveWorkoutDraft(draft);
    setSubTab('workout');
  }

  function handleStartFreeWorkout() {
    const draft: ActiveWorkoutDraft = {
      planId: null,
      planTitle:
        preferredLocation === 'home' ? 'Freies Home-Workout' : 'Freies Gym-Training',
      location: preferredLocation,
      availableEquipment: preferredEquipment,
      metValue: preferredLocation === 'home' ? 5.5 : 5.0,
      playlistId: playlists[0]?.id ?? null,
      externalMusicUrl: null,
      startedAtIso: new Date().toISOString(),
      exercises: [],
    };
    onChangeActiveWorkoutDraft(draft);
    setSubTab('workout');
  }

  async function handleLoadStarterPlans() {
    setLoadingStarters(true);
    try {
      const starters = buildStarterTrainingPlans();
      for (const plan of starters) {
        await onSavePlan(plan);
      }
    } finally {
      setLoadingStarters(false);
    }
  }

  async function handleCreateCustomExercise(e: React.FormEvent) {
    e.preventDefault();
    if (!newExName.trim()) return;
    setSavingCustomEx(true);
    try {
      const illustrationMap: Record<MuscleGroup, ExerciseCatalogItem['illustration_key']> = {
        chest: 'chest_press',
        back: 'back_row',
        legs: 'legs_squat',
        shoulders: 'shoulders_press',
        arms: 'arms_curl',
        core: 'core_plank',
        cardio: 'cardio_run',
        full_body: 'full_body',
        mobility: 'mobility_stretch',
      };
      await onSaveExercise({
        builtin_key: null,
        name: newExName.trim(),
        muscle_group: newExMuscle,
        secondary_muscles: [],
        equipment: newExEquip,
        location: newExLoc,
        tracking_type: newExTrack,
        default_met: newExMuscle === 'cardio' ? 7.0 : 5.0,
        cues: newExCue.trim() ? [newExCue.trim()] : [],
        common_mistakes: [],
        video_url: null,
        video_creator: null,
        video_start_seconds: 0,
        illustration_key: illustrationMap[newExMuscle],
        notes: null,
      });
      setNewExName('');
      setNewExCue('');
      setShowNewExerciseForm(false);
    } finally {
      setSavingCustomEx(false);
    }
  }

  // Lautstärke-Slider-Änderungen bündeln (spart Dutzende Supabase-Writes beim Ziehen)
  const playlistSaveTimersRef = useRef<Map<string, number>>(new Map());
  const latestPlaylistDraftsRef = useRef<Map<string, WorkoutPlaylist>>(new Map());

  useEffect(() => {
    const timers = playlistSaveTimersRef.current;
    return () => {
      for (const id of timers.values()) {
        window.clearTimeout(id);
      }
      timers.clear();
    };
  }, []);

  function schedulePlaylistVolumeSave(nextPlaylist: WorkoutPlaylist) {
    latestPlaylistDraftsRef.current.set(nextPlaylist.id, nextPlaylist);
    const existingTimer = playlistSaveTimersRef.current.get(nextPlaylist.id);
    if (existingTimer != null) {
      window.clearTimeout(existingTimer);
    }
    const timerId = window.setTimeout(() => {
      playlistSaveTimersRef.current.delete(nextPlaylist.id);
      const latest = latestPlaylistDraftsRef.current.get(nextPlaylist.id);
      if (!latest) return;
      latestPlaylistDraftsRef.current.delete(nextPlaylist.id);
      onSavePlaylist(
        {
          name: latest.name,
          description: latest.description,
          external_url: latest.external_url,
          master_volume: latest.master_volume,
          auto_duck_on_voice: latest.auto_duck_on_voice,
          tracks: latest.tracks,
        },
        latest.id,
      ).catch(() => {});
    }, 450);
    playlistSaveTimersRef.current.set(nextPlaylist.id, timerId);
  }

  function handleUpdateTrackVolume(
    playlist: WorkoutPlaylist,
    trackId: string,
    volumePct: number,
  ) {
    const base = latestPlaylistDraftsRef.current.get(playlist.id) ?? playlist;
    schedulePlaylistVolumeSave({
      ...base,
      tracks: base.tracks.map((t) => (t.id === trackId ? { ...t, volumePct } : t)),
    });
  }

  function handleUpdateMasterVolume(playlist: WorkoutPlaylist, masterVolume: number) {
    const base = latestPlaylistDraftsRef.current.get(playlist.id) ?? playlist;
    schedulePlaylistVolumeSave({
      ...base,
      master_volume: masterVolume,
    });
  }

  // Wenn gerade ein Live-Workout läuft und wir im Workout-Subtab sind -> fokussierte Gym-Ansicht!
  const showingLiveWorkout = Boolean(activeWorkoutDraft) && subTab === 'workout';

  return (
    <div className="space-y-5">
      {/* Schema-Hinweis falls Migration 008 noch nicht in Supabase ausgeführt wurde */}
      {schemaMissing && (
        <div className="flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
          <div>
            <p className="font-bold">Phase-4-Datenbankschema noch nicht eingerichtet</p>
            <p className="mt-0.5">
              Führe einmalig die Datei{' '}
              <code className="rounded bg-amber-100 px-1.5 py-0.5 font-mono dark:bg-amber-900/60">
                supabase/migrations/008_phase4_training_plans.sql
              </code>{' '}
              im Supabase SQL Editor aus und lade die Seite neu, damit deine Trainingspläne,
              Satz-Notationen, Influencer-Videos & Playlists in der Cloud gespeichert werden.
            </p>
          </div>
        </div>
      )}

      {/* Unter-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-2xl bg-slate-100 p-1 text-xs font-semibold dark:bg-slate-800/80">
          {(
            [
              {
                id: 'workout',
                label: activeWorkoutDraft ? 'Live-Workout ●' : 'Trainieren',
                icon: Play,
                visible: true,
              },
              {
                id: 'plans',
                label: `Pläne (${activePlans.length})`,
                icon: Dumbbell,
                visible: true,
              },
              {
                id: 'exercises',
                label: 'Übungen & Videos',
                icon: BookOpen,
                visible: showExercisesSubTab,
              },
              {
                id: 'playlist',
                label: `Playlist (${playlists.length})`,
                icon: Music2,
                visible: showPlaylistSubTab,
              },
              {
                id: 'history',
                label: `Verlauf & PRs (${sessions.length})`,
                icon: BarChart3,
                visible: showHistorySubTab,
              },
            ] as Array<{ id: TrainingSubTab; label: string; icon: typeof Play; visible: boolean }>
          )
            .filter((item) => item.visible)
            .map((item) => {
            const Icon = item.icon;
            const active = subTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSubTab(item.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 transition ${
                  active
                    ? themeCfg.tabTrainingActive
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {!showingLiveWorkout && (
          <button
            type="button"
            onClick={() => setEditingPlan('new')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xs transition ${themeCfg.primaryButtonBg}`}
          >
            <Plus className="h-4 w-4" />
            <span>Neuer Trainingsplan</span>
          </button>
        )}
      </div>

      {/* ===================================================================== */}
      {/* 1. SUB-TAB: TRAINIEREN / LIVE-WORKOUT                                 */}
      {/* ===================================================================== */}
      {subTab === 'workout' &&
        (activeWorkoutDraft ? (
          <LiveWorkoutView
            draft={activeWorkoutDraft}
            bodyWeightKg={bodyWeightKg}
            catalog={catalog}
            sessions={sessions}
            allSetLogs={setLogs}
            personalRecords={personalRecords}
            playlists={playlists}
            motivationLinks={motivationLinks}
            googleCalendarConnected={googleCalendarConnected}
            onChangeDraft={onChangeActiveWorkoutDraft}
            onCancelWorkout={() => onChangeActiveWorkoutDraft(null)}
            onFinishWorkout={async (submission) => {
              await onFinishWorkout(submission);
              setSubTab(showHistorySubTab ? 'history' : 'workout');
            }}
            onSaveExerciseOverride={onSaveExercise}
            onUpdateTrackVolume={handleUpdateTrackVolume}
            onUpdateMasterVolume={handleUpdateMasterVolume}
            showPlaylists={showPlaylistSubTab}
            showVoiceCounter={showVoiceCounter}
          />
        ) : (
          <div className="space-y-5">
            {/* Kompakter Ort- & aufklappbarer Geräte-Filter (damit Workout-Start sofort im Fokus steht) */}
            <div className="rounded-3xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs sm:px-5 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="inline-flex rounded-xl bg-slate-100 p-1 dark:bg-slate-800">
                    {(
                      [
                        { id: 'gym', label: 'Fitnessstudio', icon: Dumbbell },
                        { id: 'home', label: 'Zuhause', icon: Home },
                        { id: 'both', label: 'Alle', icon: Sparkles },
                      ] as Array<{ id: TrainingLocation; label: string; icon: typeof Dumbbell }>
                    ).map((opt) => {
                      const Icon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleLocationSelect(opt.id)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                            preferredLocation === opt.id
                              ? 'bg-emerald-600 text-white shadow-xs'
                              : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setShowEquipmentFilter((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  <span>Geräte-Filter ({preferredEquipment.length})</span>
                  {showEquipmentFilter ? (
                    <ChevronUp className="h-3.5 w-3.5" />
                  ) : (
                    <ChevronDown className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>

              {showEquipmentFilter && (
              <div className="mt-3 flex flex-wrap gap-1.5 border-t border-slate-100 pt-3 dark:border-slate-800">
                {EQUIPMENT_ORDER.map((eq) => {
                  const active = preferredEquipment.includes(eq);
                  return (
                    <button
                      key={eq}
                      type="button"
                      onClick={() => toggleEquipmentChip(eq)}
                      className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
                        active
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-slate-200 bg-white text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                      }`}
                    >
                      {active && <Check className="h-3 w-3" />}
                      <span>{EQUIPMENT_META[eq].shortLabel}</span>
                    </button>
                  );
                })}
              </div>
              )}
            </div>

            {/* Starter-Pläne laden, falls noch kein Plan vorhanden */}
            {activePlans.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-emerald-300 bg-emerald-50/40 p-6 text-center dark:border-emerald-800/70 dark:bg-emerald-950/20">
                <Dumbbell className="mx-auto h-9 w-9 text-emerald-600 dark:text-emerald-400" />
                <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                  Starte mit deinem ersten Trainingsplan
                </h3>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-600 dark:text-slate-300">
                  Lade dir mit 1 Klick 3 bewährte Starter-Pläne (Gym Ganzkörper, Gym Push &
                  Home-Workout) oder gestalte deinen eigenen Plan von Grund auf.
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    disabled={loadingStarters}
                    onClick={handleLoadStarterPlans}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {loadingStarters ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Sparkles className="h-4 w-4" />
                    )}
                    <span>3 Starter-Pläne laden (Gym & Home)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingPlan('new')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                  >
                    <Plus className="h-4 w-4" /> Eigenen Plan bauen
                  </button>
                  <button
                    type="button"
                    onClick={handleStartFreeWorkout}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300"
                  >
                    <Play className="h-4 w-4" /> Freies Training starten
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {contextFilteredPlans.map((plan) => {
                  const estKcal = calculateWorkoutCaloriesKcal(
                    plan.estimated_duration_minutes,
                    plan.default_met,
                    bodyWeightKg,
                  );
                  const isTodayScheduled = plan.scheduled_weekdays.includes(todayIsoWeekday);
                  const linkedPlaylist = playlists.find((pl) => pl.id === plan.playlist_id);

                  return (
                    <div
                      key={plan.id}
                      className={`flex flex-col justify-between rounded-3xl border bg-white p-5 shadow-xs transition dark:bg-slate-900 ${
                        isTodayScheduled
                          ? 'border-emerald-400 ring-1 ring-emerald-400/30 dark:border-emerald-600'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                              {plan.focus_tag}
                            </span>
                            <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                              {LOCATION_META[plan.location].shortLabel}
                            </span>
                            {isTodayScheduled && (
                              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:bg-amber-950/70 dark:text-amber-300">
                                Heute dran
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-1">
                            {confirmDeleteKey === `wplan:${plan.id}` ? (
                              <>
                                <button
                                  type="button"
                                  disabled={deletingKey === `wplan:${plan.id}`}
                                  onClick={() =>
                                    runConfirmedDelete(`wplan:${plan.id}`, () =>
                                      onDeletePlan(plan.id),
                                    )
                                  }
                                  className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                                >
                                  Löschen?
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(null)}
                                  className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-500 dark:border-slate-700"
                                >
                                  Nein
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setEditingPlan(plan)}
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800"
                                  title="Plan bearbeiten"
                                >
                                  <Pencil className="h-4 w-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteKey(`wplan:${plan.id}`)}
                                  className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/30"
                                  title="Trainingsplan löschen"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </button>
                              </>
                            )}
                          </div>
                        </div>

                        <h3 className="mt-2 text-base font-bold text-slate-900 dark:text-white">
                          {plan.title}
                        </h3>
                        {plan.description && (
                          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                            {plan.description}
                          </p>
                        )}

                        <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                          <span className="inline-flex items-center gap-1">
                            <Dumbbell className="h-3.5 w-3.5 text-emerald-600" />
                            {plan.exercises.length} Übungen
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />~
                            {plan.estimated_duration_minutes} Min.
                          </span>
                          <span className="inline-flex items-center gap-1 font-semibold text-orange-600 dark:text-orange-400">
                            <Flame className="h-3.5 w-3.5" />~{estKcal} kcal
                          </span>
                          {linkedPlaylist && (
                            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                              <Music2 className="h-3.5 w-3.5" /> {linkedPlaylist.name}
                            </span>
                          )}
                        </div>

                        {/* Vorschau der ersten Übungen */}
                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {plan.exercises.slice(0, 5).map((ex) => (
                            <span
                              key={ex.id}
                              className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                            >
                              {ex.exercise_name.replace(/\([^)]*\)/g, '').trim()} ({ex.target_sets}×)
                            </span>
                          ))}
                          {plan.exercises.length > 5 && (
                            <span className="rounded-lg bg-slate-50 px-2 py-1 text-[11px] text-slate-400 dark:bg-slate-800">
                              +{plan.exercises.length - 5} weitere
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleStartPlan(plan)}
                          className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white shadow-xs hover:bg-emerald-700"
                        >
                          <Play className="h-4 w-4" />
                          <span>Workout starten</span>
                        </button>
                      </div>
                    </div>
                  );
                })}

                {/* Freies Training Karte */}
                <button
                  type="button"
                  onClick={handleStartFreeWorkout}
                  className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-slate-300 bg-white/60 p-6 text-center transition hover:border-emerald-400 hover:bg-emerald-50/30 dark:border-slate-700 dark:bg-slate-900/40"
                >
                  <Plus className="h-7 w-7 text-emerald-600" />
                  <span className="mt-2 text-sm font-bold text-slate-800 dark:text-slate-100">
                    Freies Training starten
                  </span>
                  <span className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    Ohne festen Plan – Übungen spontan im Gym hinzufügen
                  </span>
                </button>
              </div>
            )}
          </div>
        ))}

      {/* ===================================================================== */}
      {/* 2. SUB-TAB: PLÄNE VERWALTEN                                           */}
      {/* ===================================================================== */}
      {subTab === 'plans' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Deine Trainingspläne
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Lege beliebig viele Gym- & Home-Pläne mit Übungen, Pausenzeiten & Musik an
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              {activePlans.length === 0 && (
                <button
                  type="button"
                  disabled={loadingStarters}
                  onClick={handleLoadStarterPlans}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-300 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Starter-Pläne laden
                </button>
              )}
              <button
                type="button"
                onClick={() => setEditingPlan('new')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" /> Plan anlegen
              </button>
            </div>
          </div>

          <div className="space-y-3">
            {activePlans.map((plan) => (
              <div
                key={plan.id}
                className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300">
                        {plan.focus_tag}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        {LOCATION_META[plan.location].label}
                      </span>
                      {plan.scheduled_weekdays.length > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          <Calendar className="h-3 w-3" />
                          {plan.scheduled_weekdays
                            .map((d) => WEEKDAY_OPTIONS.find((w) => w.value === d)?.short)
                            .filter(Boolean)
                            .join(', ')}
                        </span>
                      )}
                    </div>
                    <h4 className="mt-1.5 text-base font-bold text-slate-900 dark:text-white">
                      {plan.title}
                    </h4>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleStartPlan(plan)}
                      className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <Play className="h-3.5 w-3.5" /> Start
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingPlan(plan)}
                      className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      <Pencil className="h-3.5 w-3.5" /> Bearbeiten
                    </button>
                    {confirmDeleteKey === `plan:${plan.id}` ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingKey === `plan:${plan.id}`}
                          onClick={() =>
                            runConfirmedDelete(`plan:${plan.id}`, () => onDeletePlan(plan.id))
                          }
                          className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          Ja, löschen
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                        >
                          Nein
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`plan:${plan.id}`)}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300"
                        title="Trainingsplan löschen"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Löschen</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {plan.exercises.map((ex, idx) => {
                    const catalogItem = catalog.find((c) => c.key === ex.exercise_key);
                    return (
                      <div
                        key={ex.id}
                        className="flex items-center gap-2.5 rounded-2xl border border-slate-100 bg-slate-50/70 p-2.5 dark:border-slate-800 dark:bg-slate-800/50"
                      >
                        <ExerciseIllustration
                          illustrationKey={catalogItem?.illustration_key ?? 'full_body'}
                          muscleGroup={ex.muscle_group}
                          size="sm"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                            {idx + 1}. {ex.exercise_name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {ex.target_sets} Sätze ·{' '}
                            {ex.target_duration_seconds
                              ? formatSecondsCompact(ex.target_duration_seconds)
                              : `${ex.target_reps_min ?? 8}–${ex.target_reps_max ?? 12} Wdh.`}
                            {ex.target_weight_kg != null && ex.target_weight_kg > 0
                              ? ` · ${formatKgCompact(ex.target_weight_kg)} kg`
                              : ''}{' '}
                            · Pause {ex.rest_seconds}s
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 3. SUB-TAB: ÜBUNGEN, DARSTELLUNGEN & INFLUENCER-VIDEOS                */}
      {/* ===================================================================== */}
      {subTab === 'exercises' && (
        <div className="space-y-4">
          <div className="space-y-3 rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  Übungsbibliothek, Ausführungstipps & Influencer-Videos
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Tippe auf eine Übung, um Darstellungen, Technik-Hinweise & Videos deiner Influencer zu öffnen
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowNewExerciseForm((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700"
              >
                <Plus className="h-4 w-4" /> Eigene Übung
              </button>
            </div>

            {/* Eigene Übung anlegen */}
            {showNewExerciseForm && (
              <form
                onSubmit={handleCreateCustomExercise}
                className="grid gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/50 p-4 sm:grid-cols-3 dark:border-emerald-900/50 dark:bg-emerald-950/20"
              >
                <input
                  type="text"
                  required
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  placeholder="Übungsname (z. B. Hack Squat Maschine)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <select
                  value={newExMuscle}
                  onChange={(e) => setNewExMuscle(e.target.value as MuscleGroup)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  {MUSCLE_GROUP_ORDER.map((mg) => (
                    <option key={mg} value={mg}>
                      {MUSCLE_GROUP_META[mg].label}
                    </option>
                  ))}
                </select>
                <select
                  value={newExEquip}
                  onChange={(e) => setNewExEquip(e.target.value as EquipmentType)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  {EQUIPMENT_ORDER.map((eq) => (
                    <option key={eq} value={eq}>
                      {EQUIPMENT_META[eq].label}
                    </option>
                  ))}
                </select>
                <select
                  value={newExLoc}
                  onChange={(e) => setNewExLoc(e.target.value as TrainingLocation)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="gym">Gym</option>
                  <option value="home">Zuhause</option>
                  <option value="both">Gym & Zuhause</option>
                </select>
                <select
                  value={newExTrack}
                  onChange={(e) => setNewExTrack(e.target.value as ExerciseTrackingType)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="weight_reps">Gewicht & Wdh.</option>
                  <option value="bodyweight_reps">Körpergewicht (Wdh.)</option>
                  <option value="duration">Zeit (Sek.)</option>
                  <option value="distance_duration">Distanz & Zeit</option>
                </select>
                <input
                  type="text"
                  value={newExCue}
                  onChange={(e) => setNewExCue(e.target.value)}
                  placeholder="Wichtigster Technik-Tipp (optional)"
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900"
                />
                <div className="flex gap-2 sm:col-span-3">
                  <button
                    type="submit"
                    disabled={savingCustomEx}
                    className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    Übung speichern
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowNewExerciseForm(false)}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-900"
                  >
                    Abbrechen
                  </button>
                </div>
              </form>
            )}

            {/* Such- & Filterleiste */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-[200px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={libSearch}
                  onChange={(e) => setLibSearch(e.target.value)}
                  placeholder="Übung oder Muskelgruppe suchen..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs dark:border-slate-700 dark:bg-slate-800"
                />
              </div>
              <select
                value={libMuscle}
                onChange={(e) => setLibMuscle(e.target.value as MuscleGroup | 'all')}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">Alle Muskelgruppen</option>
                {MUSCLE_GROUP_ORDER.map((mg) => (
                  <option key={mg} value={mg}>
                    {MUSCLE_GROUP_META[mg].label}
                  </option>
                ))}
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={libOnlyMatchContext}
                  onChange={(e) => setLibOnlyMatchContext(e.target.checked)}
                  className="rounded accent-emerald-600"
                />
                Nur passend zu {LOCATION_META[preferredLocation].shortLabel}
              </label>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCatalog.map((item) => (
              <div
                key={item.key}
                className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-300 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <ExerciseIllustration
                      illustrationKey={item.illustration_key}
                      muscleGroup={item.muscle_group}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1">
                        <span
                          className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${MUSCLE_GROUP_META[item.muscle_group].badgeClass}`}
                        >
                          {MUSCLE_GROUP_META[item.muscle_group].shortLabel}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {EQUIPMENT_META[item.equipment].shortLabel}
                        </span>
                      </div>
                      <h4 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                        {item.name}
                      </h4>
                      {item.video_creator && (
                        <p className="mt-0.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                          ▶ Video: {item.video_creator}
                        </p>
                      )}
                    </div>
                  </div>

                  {item.cues[0] && (
                    <p className="mt-2.5 line-clamp-2 text-xs text-slate-600 dark:text-slate-300">
                      {item.cues[0]}
                    </p>
                  )}
                </div>

                <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setVideoModalExercise(item)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-800 hover:bg-emerald-50 hover:text-emerald-800 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-emerald-950/50"
                  >
                    {item.video_url ? (
                      <>
                        <Video className="h-3.5 w-3.5 text-rose-500" />
                        <span>Video & Tipps öffnen</span>
                      </>
                    ) : (
                      <>
                        <Info className="h-3.5 w-3.5 text-emerald-600" />
                        <span>Tipps & Influencer suchen</span>
                      </>
                    )}
                  </button>

                  {item.recordId && (
                    confirmDeleteKey === `ex:${item.recordId}` ? (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={deletingKey === `ex:${item.recordId}`}
                          onClick={() =>
                            runConfirmedDelete(`ex:${item.recordId}`, () =>
                              onDeleteExercise(item.recordId!),
                            )
                          }
                          className="rounded-xl bg-rose-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          Löschen?
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(null)}
                          className="rounded-xl border border-slate-200 px-2 py-1.5 text-[11px] text-slate-500 dark:border-slate-700"
                        >
                          Nein
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteKey(`ex:${item.recordId}`)}
                        className="rounded-xl p-2 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                        title={
                          item.isBuiltin
                            ? 'Gespeichertes Video & Notiz entfernen'
                            : 'Eigene Übung löschen'
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* 4. SUB-TAB: TRAININGS-PLAYLISTS                                       */}
      {/* ===================================================================== */}
      {subTab === 'playlist' && (
        <div className="space-y-4">
          <YouTubeMusicPlayerBar
            playlists={playlists}
            activePlaylistId={activePlaylistId}
            onSelectPlaylist={setActivePlaylistId}
            onUpdateTrackVolume={handleUpdateTrackVolume}
            onUpdateMasterVolume={handleUpdateMasterVolume}
          />
          <WorkoutPlaylistPanel
            playlists={playlists}
            activePlaylistId={activePlaylistId}
            onSelectActivePlaylist={setActivePlaylistId}
            onSavePlaylist={onSavePlaylist}
            onDeletePlaylist={onDeletePlaylist}
          />
        </div>
      )}

      {/* ===================================================================== */}
      {/* 5. SUB-TAB: VERLAUF, PRs & FORTSCHRITTSKURVE                          */}
      {/* ===================================================================== */}
      {subTab === 'history' && (
        <div className="space-y-5">
          {/* Fortschrittskurve & Bestleistungen */}
          {personalRecords.length > 0 && (
            <div className="grid gap-5 lg:grid-cols-5">
              {/* Recharts Übungs-Verlauf */}
              <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-3 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                      Kraft- & Gewichtsverlauf
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Maximalgewicht & geschätztes 1RM im Zeitverlauf
                    </p>
                  </div>
                  <select
                    value={effectiveProgressKey}
                    onChange={(e) => setSelectedProgressExerciseKey(e.target.value)}
                    className="max-w-[230px] rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    {personalRecords.map((pr) => (
                      <option key={pr.exerciseKey} value={pr.exerciseKey}>
                        {pr.exerciseName}
                      </option>
                    ))}
                  </select>
                </div>

                {progressSeries.length >= 2 ? (
                  <div className="mt-4 h-56 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={progressSeries}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#94a3b8" strokeOpacity={0.2} />
                        <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                        <YAxis tick={{ fontSize: 11 }} unit=" kg" width={48} />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey="maxWeightKg"
                          name="Max-Gewicht (kg)"
                          stroke="#059669"
                          strokeWidth={2.5}
                          dot={{ r: 4 }}
                        />
                        <Line
                          type="monotone"
                          dataKey="estimated1RmKg"
                          name="Gesch. 1RM (kg)"
                          stroke="#d97706"
                          strokeWidth={2}
                          strokeDasharray="4 4"
                          dot={{ r: 3 }}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <p className="mt-6 rounded-2xl bg-slate-50 p-5 text-center text-xs text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
                    Ab 2 absolvierten Einheiten dieser Übung erscheint hier deine Fortschrittskurve!
                  </p>
                )}
              </div>

              {/* PR-Board */}
              <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 lg:col-span-2 dark:border-slate-800 dark:bg-slate-900">
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900 dark:text-white">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Persönliche Bestleistungen (PRs)
                </h3>
                <div className="mt-3 max-h-60 space-y-2 overflow-y-auto pr-1">
                  {personalRecords.slice(0, 10).map((pr) => (
                    <button
                      key={pr.exerciseKey}
                      type="button"
                      onClick={() => setSelectedProgressExerciseKey(pr.exerciseKey)}
                      className={`flex w-full items-center justify-between rounded-2xl border p-2.5 text-left transition ${
                        effectiveProgressKey === pr.exerciseKey
                          ? 'border-emerald-400 bg-emerald-50/60 dark:bg-emerald-950/30'
                          : 'border-slate-100 bg-slate-50/70 hover:border-slate-200 dark:border-slate-800 dark:bg-slate-800/50'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {pr.exerciseName}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {pr.totalCompletedSets} Sätze ·{' '}
                          {pr.achievedDate ? formatGermanDateShort(pr.achievedDate) : ''}
                        </p>
                      </div>
                      <div className="text-right">
                        {pr.bestWeightKg != null ? (
                          <>
                            <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                              {formatKgCompact(pr.bestWeightKg)} kg
                              {pr.bestWeightReps ? ` × ${pr.bestWeightReps}` : ''}
                            </p>
                            {pr.bestEstimated1RmKg != null && (
                              <p className="text-[10px] text-amber-600 dark:text-amber-400">
                                1RM ~{formatKgCompact(pr.bestEstimated1RmKg)} kg
                              </p>
                            )}
                          </>
                        ) : pr.bestReps != null ? (
                          <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                            {pr.bestReps} Wdh.
                          </p>
                        ) : pr.bestDurationSeconds != null ? (
                          <p className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                            {formatSecondsCompact(pr.bestDurationSeconds)}
                          </p>
                        ) : null}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Trainings-Historie */}
          <div className="rounded-3xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Abgeschlossene Trainings ({sessions.length})
            </h3>

            {sessions.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Noch kein Training protokolliert. Starte im Tab „Trainieren“ deine erste Einheit!
              </p>
            ) : (
              <div className="mt-3 space-y-2.5">
                {sessions.map((session) => {
                  const isOpen = expandedSessionId === session.id;
                  const sessionSets = setLogs
                    .filter((l) => l.session_id === session.id)
                    .sort((a, b) => a.set_number - b.set_number);

                  // Gruppieren nach Übung
                  const byExercise = new Map<string, WorkoutSetLog[]>();
                  for (const s of sessionSets) {
                    const list = byExercise.get(s.exercise_name) ?? [];
                    list.push(s);
                    byExercise.set(s.exercise_name, list);
                  }

                  return (
                    <div
                      key={session.id}
                      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSessionId((prev) => (prev === session.id ? null : session.id))
                          }
                          className="flex flex-1 items-center gap-3 text-left"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950/70 dark:text-emerald-300">
                            <Dumbbell className="h-5 w-5" />
                          </div>
                          <div>
                            <p className="text-sm font-bold text-slate-900 dark:text-white">
                              {session.plan_title}
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                              {formatGermanDateShort(session.session_date)} · {session.duration_minutes} Min. ·{' '}
                              <span className="font-semibold text-orange-600 dark:text-orange-400">
                                {session.calories_burned_kcal} kcal
                              </span>{' '}
                              · {session.total_sets} Sätze
                              {session.total_volume_kg > 0
                                ? ` · ${Math.round(session.total_volume_kg).toLocaleString('de-DE')} kg`
                                : ''}
                            </p>
                          </div>
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSessionId((prev) =>
                                prev === session.id ? null : session.id,
                              )
                            }
                            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200 dark:hover:bg-slate-700"
                          >
                            {isOpen ? (
                              <ChevronUp className="h-4 w-4" />
                            ) : (
                              <ChevronDown className="h-4 w-4" />
                            )}
                          </button>
                          {confirmDeleteKey === `sess:${session.id}` ? (
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={deletingKey === `sess:${session.id}`}
                                onClick={() =>
                                  runConfirmedDelete(`sess:${session.id}`, () =>
                                    onDeleteWorkoutSession(session.id),
                                  )
                                }
                                className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                              >
                                Löschen?
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteKey(null)}
                                className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] text-slate-500 dark:border-slate-700"
                              >
                                Nein
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteKey(`sess:${session.id}`)}
                              className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                              title="Trainingsprotokoll löschen"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Löschen</span>
                            </button>
                          )}
                        </div>
                      </div>

                      {isOpen && (
                        <div className="mt-3 space-y-2 border-t border-slate-200/80 pt-3 text-xs dark:border-slate-700">
                          {session.notes && (
                            <p className="italic text-slate-600 dark:text-slate-300">
                              „{session.notes}“
                            </p>
                          )}
                          {Array.from(byExercise.entries()).map(([exName, logs]) => (
                            <div
                              key={exName}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-3 py-2 dark:bg-slate-900"
                            >
                              <span className="font-semibold text-slate-800 dark:text-slate-100">
                                {exName}
                              </span>
                              <div className="flex flex-wrap gap-1.5">
                                {logs.map((l) => (
                                  <span
                                    key={l.id}
                                    className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-200"
                                  >
                                    {l.weight_kg != null && l.weight_kg > 0
                                      ? `${l.reps ?? 0}×${formatKgCompact(l.weight_kg)} kg`
                                      : l.reps != null
                                        ? `${l.reps} Wdh.`
                                        : l.duration_seconds != null
                                          ? formatSecondsCompact(l.duration_seconds)
                                          : '✓'}
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Plan-Editor Modal */}
      {editingPlan && (
        <PlanEditorModal
          existingPlan={editingPlan === 'new' ? null : editingPlan}
          catalog={catalog}
          playlists={playlists}
          sessions={sessions}
          setLogs={setLogs}
          onClose={() => setEditingPlan(null)}
          onSave={onSavePlan}
          onDelete={onDeletePlan}
          onCreateCustomExercise={(payload) => onSaveExercise(payload, null)}
        />
      )}

      {/* Ausführungs- & Influencer-Video Modal */}
      {videoModalExercise && (
        <ExerciseVideoModal
          exercise={videoModalExercise}
          motivationLinks={motivationLinks}
          onClose={() => setVideoModalExercise(null)}
          onSaveExerciseOverride={onSaveExercise}
          onDeleteExerciseRecord={onDeleteExercise}
        />
      )}
    </div>
  );
}
