import { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Loader2,
  Music2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  EQUIPMENT_META,
  EQUIPMENT_ORDER,
  LOCATION_META,
  MUSCLE_GROUP_META,
  MUSCLE_GROUP_ORDER,
  inferExerciseMetadataFromName,
  isExerciseCompatibleWithContext,
  searchExerciseCatalog,
} from '../lib/exerciseLibrary';
import { WEEKDAY_OPTIONS } from '../lib/schedule';
import { formatPhase4Error } from '../lib/trainingApi';
import { getLastExercisePerformance } from '../lib/training';
import type { IsoWeekday } from '../types/schedule';
import type {
  EquipmentType,
  ExerciseCatalogItem,
  MuscleGroup,
  NewTrainingExerciseRecord,
  NewTrainingPlan,
  NewTrainingPlanExercise,
  TrainingExerciseRecord,
  TrainingLocation,
  TrainingPlan,
  WorkoutPlaylist,
  WorkoutSession,
  WorkoutSetLog,
} from '../types/training';
import { ExerciseIllustration } from './ExerciseIllustration';

interface PlanEditorModalProps {
  existingPlan?: TrainingPlan | null;
  catalog: ExerciseCatalogItem[];
  playlists: WorkoutPlaylist[];
  sessions?: WorkoutSession[];
  setLogs?: WorkoutSetLog[];
  onClose: () => void;
  onSave: (planData: NewTrainingPlan, existingId?: string | null) => Promise<void>;
  onDelete?: (planId: string) => Promise<void>;
  onCreateCustomExercise?: (
    payload: NewTrainingExerciseRecord,
  ) => Promise<TrainingExerciseRecord>;
}

const FOCUS_TAGS = [
  'Ganzkörper',
  'Push',
  'Pull',
  'Beine',
  'Oberkörper',
  'Unterkörper',
  'Home',
  'Cardio & Core',
];

export function PlanEditorModal({
  existingPlan,
  catalog,
  playlists,
  sessions = [],
  setLogs = [],
  onClose,
  onSave,
  onDelete,
  onCreateCustomExercise,
}: PlanEditorModalProps) {
  const [title, setTitle] = useState(existingPlan?.title ?? '');
  const [description, setDescription] = useState(existingPlan?.description ?? '');
  const [location, setLocation] = useState<TrainingLocation>(existingPlan?.location ?? 'gym');
  const [availableEquipment, setAvailableEquipment] = useState<EquipmentType[]>(
    existingPlan?.available_equipment?.length
      ? existingPlan.available_equipment
      : LOCATION_META[existingPlan?.location ?? 'gym'].defaultEquipment,
  );
  const [focusTag, setFocusTag] = useState(existingPlan?.focus_tag ?? 'Ganzkörper');
  const [weekdays, setWeekdays] = useState<IsoWeekday[]>(existingPlan?.scheduled_weekdays ?? []);
  const [estimatedDuration, setEstimatedDuration] = useState(
    existingPlan?.estimated_duration_minutes ?? 50,
  );
  const [defaultMet, setDefaultMet] = useState(existingPlan?.default_met ?? 5.0);
  const [playlistId, setPlaylistId] = useState<string>(existingPlan?.playlist_id ?? '');
  const [externalMusicUrl, setExternalMusicUrl] = useState(
    existingPlan?.external_music_url ?? '',
  );

  const [exercises, setExercises] = useState<NewTrainingPlanExercise[]>(
    existingPlan?.exercises.map((ex, idx) => ({
      exercise_key: ex.exercise_key,
      exercise_name: ex.exercise_name,
      muscle_group: ex.muscle_group,
      equipment: ex.equipment,
      tracking_type: ex.tracking_type,
      sort_order: idx,
      target_sets: ex.target_sets,
      target_weight_kg: ex.target_weight_kg ?? null,
      target_reps_min: ex.target_reps_min,
      target_reps_max: ex.target_reps_max,
      target_duration_seconds: ex.target_duration_seconds,
      rest_seconds: ex.rest_seconds,
      notes: ex.notes,
    })) ?? [],
  );

  const [pickerSearch, setPickerSearch] = useState('');
  const [pickerMuscle, setPickerMuscle] = useState<MuscleGroup | 'all'>('all');
  const [onlyCompatible, setOnlyCompatible] = useState(true);
  const [creatingInlineExercise, setCreatingInlineExercise] = useState(false);
  const [confirmDeletePlan, setConfirmDeletePlan] = useState(false);
  const [deletingPlan, setDeletingPlan] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const catalogByKey = useMemo(() => new Map(catalog.map((c) => [c.key, c])), [catalog]);

  const filteredCatalog = useMemo(() => {
    const basePool = catalog.filter((item) => {
      if (pickerMuscle !== 'all' && item.muscle_group !== pickerMuscle) return false;
      if (onlyCompatible && !isExerciseCompatibleWithContext(item, location, availableEquipment)) {
        return false;
      }
      return true;
    });
    return searchExerciseCatalog(basePool, pickerSearch);
  }, [catalog, pickerSearch, pickerMuscle, onlyCompatible, location, availableEquipment]);

  const inferredInlineMeta = useMemo(() => {
    const trimmed = pickerSearch.trim();
    if (trimmed.length < 2) return null;
    return inferExerciseMetadataFromName(trimmed, location);
  }, [pickerSearch, location]);

  async function handleQuickCreateAndAddExercise() {
    const trimmed = pickerSearch.trim();
    if (trimmed.length < 2) return;
    const meta = inferExerciseMetadataFromName(trimmed, location);
    const chosenMuscle = pickerMuscle !== 'all' ? pickerMuscle : meta.muscle_group;

    setCreatingInlineExercise(true);
    setError(null);
    try {
      let exerciseKey = `custom:local-${Date.now()}`;
      if (onCreateCustomExercise) {
        const saved = await onCreateCustomExercise({
          builtin_key: null,
          name: trimmed,
          muscle_group: chosenMuscle,
          secondary_muscles: [],
          equipment: meta.equipment,
          location: meta.location,
          tracking_type: meta.tracking_type,
          default_met: meta.default_met,
          cues: [],
          common_mistakes: [],
          video_url: null,
          video_creator: null,
          video_start_seconds: 0,
          illustration_key: meta.illustration_key,
          notes: null,
        });
        exerciseKey = `custom:${saved.id}`;
      }

      const isTimeBased =
        meta.tracking_type === 'duration' || meta.tracking_type === 'distance_duration';
      setExercises((prev) => [
        ...prev,
        {
          exercise_key: exerciseKey,
          exercise_name: trimmed,
          muscle_group: chosenMuscle,
          equipment: meta.equipment,
          tracking_type: meta.tracking_type,
          sort_order: prev.length,
          target_sets: 3,
          target_reps_min: isTimeBased ? null : 8,
          target_reps_max: isTimeBased ? null : 12,
          target_duration_seconds: isTimeBased ? 45 : null,
          rest_seconds: 90,
          notes: null,
        },
      ]);
      setPickerSearch('');
    } catch (err) {
      setError(
        formatPhase4Error(err, 'Eigene Übung konnte nicht angelegt werden.'),
      );
    } finally {
      setCreatingInlineExercise(false);
    }
  }

  function handleLocationChange(nextLoc: TrainingLocation) {
    setLocation(nextLoc);
    setAvailableEquipment(LOCATION_META[nextLoc].defaultEquipment);
    if (nextLoc === 'home' && defaultMet === 5.0) {
      setDefaultMet(5.5);
    }
  }

  function toggleEquipment(eq: EquipmentType) {
    setAvailableEquipment((prev) =>
      prev.includes(eq) ? prev.filter((item) => item !== eq) : [...prev, eq],
    );
  }

  function toggleWeekday(day: IsoWeekday) {
    setWeekdays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => a - b),
    );
  }

  function addExerciseFromCatalog(item: ExerciseCatalogItem) {
    setExercises((prev) => [
      ...prev,
      {
        exercise_key: item.key,
        exercise_name: item.name,
        muscle_group: item.muscle_group,
        equipment: item.equipment,
        tracking_type: item.tracking_type,
        sort_order: prev.length,
        target_sets: 3,
        target_weight_kg: null,
        target_reps_min: item.default_reps_min,
        target_reps_max: item.default_reps_max,
        target_duration_seconds: item.default_duration_seconds,
        rest_seconds: item.default_rest_seconds,
        notes: item.notes,
      },
    ]);
  }

  function updateExerciseAt(index: number, patch: Partial<NewTrainingPlanExercise>) {
    setExercises((prev) => prev.map((ex, i) => (i === index ? { ...ex, ...patch } : ex)));
  }

  function moveExercise(index: number, direction: -1 | 1) {
    setExercises((prev) => {
      const target = index + direction;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy.map((ex, i) => ({ ...ex, sort_order: i }));
    });
  }

  function removeExercise(index: number) {
    setExercises((prev) =>
      prev.filter((_, i) => i !== index).map((ex, i) => ({ ...ex, sort_order: i })),
    );
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError('Bitte gib deinem Trainingsplan einen Namen (z. B. „Gym Ganzkörper“).');
      return;
    }
    if (exercises.length === 0) {
      setError('Bitte füge mindestens eine Übung zu deinem Plan hinzu.');
      return;
    }

    setSaving(true);
    setError(null);
    const cleanedMusicUrl = externalMusicUrl.trim();
    const normalizedMusicUrl = cleanedMusicUrl
      ? /^https?:\/\//i.test(cleanedMusicUrl)
        ? cleanedMusicUrl
        : `https://${cleanedMusicUrl}`
      : null;

    try {
      await onSave(
        {
          title: title.trim(),
          description: description.trim() || null,
          location,
          available_equipment: availableEquipment,
          focus_tag: focusTag,
          scheduled_weekdays: weekdays,
          estimated_duration_minutes: Math.max(5, Math.min(300, Math.round(estimatedDuration || 45))),
          default_met: Math.max(1.5, Math.min(20, Math.round((defaultMet || 5.0) * 10) / 10)),
          playlist_id: playlistId || null,
          external_music_url: normalizedMusicUrl,
          is_archived: existingPlan?.is_archived ?? false,
          sort_order: existingPlan?.sort_order ?? 0,
          exercises: exercises.map((ex, idx) => ({ ...ex, sort_order: idx })),
        },
        existingPlan?.id ?? null,
      );
      onClose();
    } catch (err) {
      setError(
        formatPhase4Error(err, 'Trainingsplan konnte nicht gespeichert werden.'),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5">
      <form
        noValidate
        onSubmit={handleSubmit}
        className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-base font-bold text-slate-900 sm:text-lg dark:text-white">
              {existingPlan ? 'Trainingsplan bearbeiten' : 'Neuen Trainingsplan gestalten'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Wähle Gym oder Zuhause, vorhandene Ausrüstung, Übungen & Pausenzeit
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Inhalt */}
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          {error && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}

          {/* Basis-Infos */}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Plan-Name *
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="z. B. Gym Push-Day oder Ganzkörper A"
                className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Fokus / Split
              </label>
              <div className="flex flex-wrap gap-1.5">
                {FOCUS_TAGS.map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setFocusTag(tag)}
                    className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                      focusTag === tag
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Trainingsort & Ausrüstung */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-slate-800/40">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                Trainingsort & verfügbare Ausrüstung
              </span>
              <div className="inline-flex rounded-xl bg-white p-1 shadow-2xs dark:bg-slate-900">
                {(['gym', 'home', 'both'] as TrainingLocation[]).map((loc) => (
                  <button
                    key={loc}
                    type="button"
                    onClick={() => handleLocationChange(loc)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition ${
                      location === loc
                        ? 'bg-emerald-600 text-white'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
                    }`}
                  >
                    {LOCATION_META[loc].shortLabel}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {EQUIPMENT_ORDER.map((eq) => {
                const active = availableEquipment.includes(eq);
                return (
                  <button
                    key={eq}
                    type="button"
                    onClick={() => toggleEquipment(eq)}
                    className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-emerald-500 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                        : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400'
                    }`}
                  >
                    {active && <Check className="h-3 w-3" />}
                    <span>{EQUIPMENT_META[eq].shortLabel}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Zeitplan, Kalorien-MET & Musik */}
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                Wochentage (optional)
              </label>
              <div className="flex flex-wrap gap-1">
                {WEEKDAY_OPTIONS.map((w) => {
                  const active = weekdays.includes(w.value);
                  return (
                    <button
                      key={w.value}
                      type="button"
                      onClick={() => toggleWeekday(w.value)}
                      className={`h-8 w-8 rounded-lg text-xs font-bold transition ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      {w.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  Dauer (Min.)
                </label>
                <input
                  type="number"
                  min={10}
                  max={240}
                  value={estimatedDuration}
                  onChange={(e) => setEstimatedDuration(Number(e.target.value) || 45)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-200">
                  MET-Wert (kcal)
                </label>
                <input
                  type="number"
                  step="any"
                  min={1.5}
                  max={20}
                  value={defaultMet}
                  onChange={(e) => setDefaultMet(Number(e.target.value) || 5.0)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <Music2 className="h-3.5 w-3.5 text-emerald-600" /> Trainings-Playlist
              </label>
              <select
                value={playlistId}
                onChange={(e) => setPlaylistId(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="">Keine Playlist verknüpft</option>
                {playlists.map((pl) => (
                  <option key={pl.id} value={pl.id}>
                    {pl.name} ({pl.tracks.length} Songs)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kurze Notiz zum Plan (optional)"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
            <input
              type="text"
              value={externalMusicUrl}
              onChange={(e) => setExternalMusicUrl(e.target.value)}
              placeholder="Optional: Spotify / YouTube Music Playlist-Link"
              className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          {/* Ausgewählte Übungen im Plan */}
          <div className="space-y-2.5">
            <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
              Übungen im Plan ({exercises.length})
            </h4>

            {exercises.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Wähle unten Übungen aus der Bibliothek per Klick aus.
              </p>
            ) : (
              <div className="space-y-2">
                {exercises.map((ex, idx) => {
                  const catalogItem = catalogByKey.get(ex.exercise_key);
                  const lastPerf = getLastExercisePerformance(ex.exercise_key, sessions, setLogs);
                  const isTimeBased =
                    ex.tracking_type === 'duration' || ex.tracking_type === 'distance_duration';
                  return (
                    <div
                      key={`${ex.exercise_key}-${idx}`}
                      className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 dark:border-slate-700 dark:bg-slate-800/60"
                    >
                      <ExerciseIllustration
                        illustrationKey={catalogItem?.illustration_key ?? 'full_body'}
                        muscleGroup={ex.muscle_group}
                        size="sm"
                      />

                      <div className="min-w-[160px] flex-1">
                        <p className="text-xs font-bold text-slate-900 sm:text-sm dark:text-white">
                          {idx + 1}. {ex.exercise_name}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400">
                          {MUSCLE_GROUP_META[ex.muscle_group].shortLabel} ·{' '}
                          {EQUIPMENT_META[ex.equipment].shortLabel}
                        </p>
                        {lastPerf && (
                          <p className="mt-0.5 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                            Letztes Training: {lastPerf.summaryLabel}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <label className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-500">Sätze</span>
                          <input
                            type="number"
                            min={1}
                            max={20}
                            value={ex.target_sets}
                            onChange={(e) =>
                              updateExerciseAt(idx, {
                                target_sets: Math.max(1, Number(e.target.value) || 1),
                              })
                            }
                            className="w-13 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-center font-semibold dark:border-slate-700 dark:bg-slate-900"
                          />
                        </label>

                        {!isTimeBased && (
                          <label className="flex items-center gap-1" title="Eingestelltes Gewicht (oder Hilfsgewicht) als Startwert & Vergleich">
                            <span className="text-[11px] text-slate-500">kg</span>
                            <input
                              type="number"
                              step="any"
                              min={0}
                              max={1000}
                              placeholder="—"
                              value={ex.target_weight_kg ?? ''}
                              onChange={(e) =>
                                updateExerciseAt(idx, {
                                  target_weight_kg:
                                    e.target.value === '' ? null : Number(e.target.value),
                                })
                              }
                              className="w-16 rounded-lg border border-emerald-200 bg-emerald-50/50 px-1.5 py-1 text-center font-bold text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
                            />
                          </label>
                        )}

                        {isTimeBased ? (
                          <label className="flex items-center gap-1">
                            <span className="text-[11px] text-slate-500">Ziel (Sek.)</span>
                            <input
                              type="number"
                              min={5}
                              max={7200}
                              value={ex.target_duration_seconds ?? 45}
                              onChange={(e) =>
                                updateExerciseAt(idx, {
                                  target_duration_seconds: Math.max(
                                    5,
                                    Number(e.target.value) || 45,
                                  ),
                                })
                              }
                              className="w-16 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-center font-semibold dark:border-slate-700 dark:bg-slate-900"
                            />
                          </label>
                        ) : (
                          <label className="flex items-center gap-1">
                            <span className="text-[11px] text-slate-500">Wdh.</span>
                            <input
                              type="number"
                              min={1}
                              max={200}
                              value={ex.target_reps_min ?? 8}
                              onChange={(e) =>
                                updateExerciseAt(idx, {
                                  target_reps_min: Math.max(1, Number(e.target.value) || 8),
                                })
                              }
                              className="w-12 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-center font-semibold dark:border-slate-700 dark:bg-slate-900"
                            />
                            <span className="text-slate-400">–</span>
                            <input
                              type="number"
                              min={1}
                              max={200}
                              value={ex.target_reps_max ?? 12}
                              onChange={(e) =>
                                updateExerciseAt(idx, {
                                  target_reps_max: Math.max(1, Number(e.target.value) || 12),
                                })
                              }
                              className="w-12 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-center font-semibold dark:border-slate-700 dark:bg-slate-900"
                            />
                          </label>
                        )}

                        <label className="flex items-center gap-1">
                          <span className="text-[11px] text-slate-500">Pause (s)</span>
                          <input
                            type="number"
                            min={10}
                            max={600}
                            step={5}
                            value={ex.rest_seconds}
                            onChange={(e) =>
                              updateExerciseAt(idx, {
                                rest_seconds: Math.max(10, Number(e.target.value) || 90),
                              })
                            }
                            className="w-15 rounded-lg border border-slate-200 bg-slate-50 px-1.5 py-1 text-center font-semibold dark:border-slate-700 dark:bg-slate-900"
                          />
                        </label>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveExercise(idx, -1)}
                          disabled={idx === 0}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                          title="Nach oben"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveExercise(idx, 1)}
                          disabled={idx === exercises.length - 1}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:hover:bg-slate-700"
                          title="Nach unten"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeExercise(idx)}
                          className="rounded-lg p-1.5 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                          title="Entfernen"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Übungs-Auswahl */}
          <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/30">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-xs font-bold uppercase tracking-wide text-slate-700 dark:text-slate-200">
                Übung hinzufügen
              </h4>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                <input
                  type="checkbox"
                  checked={onlyCompatible}
                  onChange={(e) => setOnlyCompatible(e.target.checked)}
                  className="rounded accent-emerald-600"
                />
                Nur passend zu Ort & Ausrüstung
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <div className="relative min-w-[180px] flex-1">
                <Search className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                  placeholder="Übung suchen oder frei eintippen (z. B. Klimmzug Hammergriff Maschine)..."
                  className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <select
                value={pickerMuscle}
                onChange={(e) => setPickerMuscle(e.target.value as MuscleGroup | 'all')}
                className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
              >
                <option value="all">Alle Muskelgruppen</option>
                {MUSCLE_GROUP_ORDER.map((mg) => (
                  <option key={mg} value={mg}>
                    {MUSCLE_GROUP_META[mg].label}
                  </option>
                ))}
              </select>
            </div>

            {/* 1-Klick-Option: Eingetippte Übung direkt als eigene Übung speichern & übernehmen */}
            {pickerSearch.trim().length >= 2 && inferredInlineMeta && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs dark:border-emerald-900/60 dark:bg-emerald-950/30">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-emerald-900 dark:text-emerald-200">
                    Genau als eigene Übung übernehmen: „{pickerSearch.trim()}“
                  </p>
                  <p className="text-[11px] text-emerald-700/90 dark:text-emerald-300/80">
                    Automatisch erkannt:{' '}
                    {MUSCLE_GROUP_META[
                      pickerMuscle !== 'all' ? pickerMuscle : inferredInlineMeta.muscle_group
                    ].label}{' '}
                    · {EQUIPMENT_META[inferredInlineMeta.equipment].shortLabel} (wird in deiner
                    Bibliothek gespeichert)
                  </p>
                </div>
                <button
                  type="button"
                  disabled={creatingInlineExercise}
                  onClick={handleQuickCreateAndAddExercise}
                  className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {creatingInlineExercise ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" />
                  )}
                  <span>Anlegen & hinzufügen</span>
                </button>
              </div>
            )}

            {filteredCatalog.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
                Keine passende Vorlage gefunden – klicke einfach oben auf{' '}
                <strong>„Anlegen & hinzufügen“</strong>, um „{pickerSearch.trim()}“ direkt in
                deinen Plan aufzunehmen!
              </p>
            ) : (
              <div className="grid max-h-56 gap-2 overflow-y-auto sm:grid-cols-2">
                {filteredCatalog.map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => addExerciseFromCatalog(item)}
                    className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2 text-left transition hover:border-emerald-400 hover:bg-emerald-50/40 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-emerald-600"
                  >
                    <ExerciseIllustration
                      illustrationKey={item.illustration_key}
                      muscleGroup={item.muscle_group}
                      size="sm"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-slate-900 dark:text-white">
                        {item.name}
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        {MUSCLE_GROUP_META[item.muscle_group].shortLabel} ·{' '}
                        {EQUIPMENT_META[item.equipment].shortLabel}
                      </p>
                    </div>
                    <Plus className="h-4 w-4 shrink-0 text-emerald-600" />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="space-y-2 border-t border-slate-100 px-5 py-3.5 dark:border-slate-800">
          {error && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </div>
          )}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              {existingPlan && onDelete && (
                confirmDeletePlan ? (
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-semibold text-rose-700 dark:text-rose-300">
                      Plan wirklich löschen?
                    </span>
                    <button
                      type="button"
                      disabled={deletingPlan}
                      onClick={async () => {
                        setDeletingPlan(true);
                        setError(null);
                        try {
                          await onDelete(existingPlan.id);
                          onClose();
                        } catch (err) {
                          setError(formatPhase4Error(err, 'Plan konnte nicht gelöscht werden.'));
                          setConfirmDeletePlan(false);
                        } finally {
                          setDeletingPlan(false);
                        }
                      }}
                      className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      {deletingPlan ? 'Lösche…' : 'Ja, löschen'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeletePlan(false)}
                      className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300"
                    >
                      Nein
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDeletePlan(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Plan löschen</span>
                  </button>
                )
              )}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Abbrechen
              </button>
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                <span>Trainingsplan speichern</span>
              </button>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
