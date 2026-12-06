import type { IsoWeekday } from './schedule';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'legs'
  | 'shoulders'
  | 'arms'
  | 'core'
  | 'cardio'
  | 'full_body'
  | 'mobility';

export type EquipmentType =
  | 'machine'
  | 'barbell'
  | 'dumbbell'
  | 'cable'
  | 'bodyweight'
  | 'bands'
  | 'kettlebell'
  | 'cardio_machine'
  | 'other';

export type TrainingLocation = 'gym' | 'home' | 'both';

export type ExerciseTrackingType =
  | 'weight_reps'
  | 'bodyweight_reps'
  | 'duration'
  | 'distance_duration';

export type SetLoggedVia = 'touch' | 'voice_count' | 'voice_dictation';

export type ExerciseIllustrationKey =
  | 'chest_press'
  | 'chest_fly'
  | 'back_pull'
  | 'back_row'
  | 'legs_squat'
  | 'legs_hinge'
  | 'legs_extension'
  | 'shoulders_press'
  | 'shoulders_raise'
  | 'arms_curl'
  | 'arms_triceps'
  | 'core_plank'
  | 'core_crunch'
  | 'cardio_run'
  | 'cardio_bike'
  | 'mobility_stretch'
  | 'full_body';

export interface BuiltinExerciseDefinition {
  key: string; // e.g. "builtin:bench_press"
  builtinId: string; // e.g. "bench_press"
  name: string;
  muscle_group: MuscleGroup;
  secondary_muscles: MuscleGroup[];
  equipment: EquipmentType;
  location: TrainingLocation;
  tracking_type: ExerciseTrackingType;
  default_met: number;
  cues: string[];
  common_mistakes: string[];
  illustration_key: ExerciseIllustrationKey;
  keywords: string[];
  default_rest_seconds: number;
  default_reps_min: number | null;
  default_reps_max: number | null;
  default_duration_seconds: number | null;
}

export interface TrainingExerciseRecord {
  id: string;
  user_id: string;
  builtin_key: string | null;
  name: string;
  muscle_group: MuscleGroup;
  secondary_muscles: MuscleGroup[];
  equipment: EquipmentType;
  location: TrainingLocation;
  tracking_type: ExerciseTrackingType;
  default_met: number;
  cues: string[];
  common_mistakes: string[];
  video_url: string | null;
  video_creator: string | null;
  video_start_seconds: number;
  illustration_key: ExerciseIllustrationKey;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export type NewTrainingExerciseRecord = Omit<
  TrainingExerciseRecord,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;

/** Einheitliches Übungsobjekt in der App (Basis-Bibliothek + optionale Nutzer-Videos/Notizen oder eigene Übung). */
export interface ExerciseCatalogItem {
  key: string; // "builtin:<id>" oder "custom:<uuid>"
  isBuiltin: boolean;
  recordId: string | null; // UUID aus training_exercises, falls gespeichert/überschrieben
  builtinKey: string | null;
  name: string;
  muscle_group: MuscleGroup;
  secondary_muscles: MuscleGroup[];
  equipment: EquipmentType;
  location: TrainingLocation;
  tracking_type: ExerciseTrackingType;
  default_met: number;
  cues: string[];
  common_mistakes: string[];
  video_url: string | null;
  video_creator: string | null;
  video_start_seconds: number;
  illustration_key: ExerciseIllustrationKey;
  notes: string | null;
  keywords: string[];
  default_rest_seconds: number;
  default_reps_min: number | null;
  default_reps_max: number | null;
  default_duration_seconds: number | null;
}

export interface WorkoutPlaylistTrack {
  id: string;
  title: string;
  artist: string;
  youtubeVideoId: string;
  youtubeUrl: string;
  thumbnailUrl: string | null;
  durationLabel: string | null;
  /** Individuelle Lautstärke-Balance (20..100 %), damit Songs gleichmäßig laut wirken. */
  volumePct: number;
}

export interface WorkoutPlaylist {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  external_url: string | null;
  master_volume: number; // 0..100
  auto_duck_on_voice: boolean;
  tracks: WorkoutPlaylistTrack[];
  created_at?: string;
  updated_at?: string;
}

export type NewWorkoutPlaylist = Omit<
  WorkoutPlaylist,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;

export interface TrainingPlanExercise {
  id: string;
  user_id: string;
  plan_id: string;
  exercise_key: string;
  exercise_name: string;
  muscle_group: MuscleGroup;
  equipment: EquipmentType;
  tracking_type: ExerciseTrackingType;
  sort_order: number;
  target_sets: number;
  target_weight_kg: number | null;
  target_reps_min: number | null;
  target_reps_max: number | null;
  target_duration_seconds: number | null;
  rest_seconds: number;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export type NewTrainingPlanExercise = Omit<
  TrainingPlanExercise,
  'id' | 'user_id' | 'plan_id' | 'created_at' | 'updated_at' | 'target_weight_kg'
> & {
  target_weight_kg?: number | null;
};

export interface TrainingPlan {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  location: TrainingLocation;
  available_equipment: EquipmentType[];
  focus_tag: string;
  scheduled_weekdays: IsoWeekday[];
  estimated_duration_minutes: number;
  default_met: number;
  playlist_id: string | null;
  external_music_url: string | null;
  is_archived: boolean;
  sort_order: number;
  exercises: TrainingPlanExercise[];
  created_at?: string;
  updated_at?: string;
}

export type NewTrainingPlan = Omit<
  TrainingPlan,
  'id' | 'user_id' | 'exercises' | 'created_at' | 'updated_at'
> & {
  exercises: NewTrainingPlanExercise[];
};

export interface WorkoutSession {
  id: string;
  user_id: string;
  plan_id: string | null;
  plan_title: string;
  session_date: string; // YYYY-MM-DD
  started_at: string;
  finished_at: string;
  duration_minutes: number;
  location: TrainingLocation;
  met_value: number;
  calories_burned_kcal: number;
  total_sets: number;
  total_reps: number;
  total_volume_kg: number;
  feeling_rating: number | null; // 1..5
  notes: string | null;
  calendar_event_id: string | null;
  created_at?: string;
  updated_at?: string;
}

export type NewWorkoutSession = Omit<
  WorkoutSession,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;

export interface WorkoutSetLog {
  id: string;
  user_id: string;
  session_id: string;
  exercise_key: string;
  exercise_name: string;
  muscle_group: MuscleGroup;
  set_number: number;
  weight_kg: number | null;
  reps: number | null;
  duration_seconds: number | null;
  distance_km: number | null;
  is_warmup: boolean;
  completed: boolean;
  logged_via: SetLoggedVia;
  notes: string | null;
  created_at?: string;
}

export type NewWorkoutSetLog = Omit<
  WorkoutSetLog,
  'id' | 'user_id' | 'session_id' | 'created_at'
>;

/** Live-Draft im Browser (LocalStorage-gesichert gegen versehentliches Neuladen im Gym). */
export interface ActiveWorkoutSetDraft {
  id: string;
  setNumber: number;
  weightKg: number | null;
  reps: number | null;
  durationSeconds: number | null;
  distanceKm: number | null;
  isWarmup: boolean;
  completed: boolean;
  loggedVia: SetLoggedVia;
  notes: string;
}

export interface ActiveWorkoutExerciseDraft {
  id: string;
  exerciseKey: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  equipment: EquipmentType;
  trackingType: ExerciseTrackingType;
  targetRepsMin: number | null;
  targetRepsMax: number | null;
  targetDurationSeconds: number | null;
  restSeconds: number;
  notes: string;
  sets: ActiveWorkoutSetDraft[];
}

export interface ActiveWorkoutDraft {
  planId: string | null;
  planTitle: string;
  location: TrainingLocation;
  availableEquipment: EquipmentType[];
  metValue: number;
  playlistId: string | null;
  externalMusicUrl: string | null;
  startedAtIso: string;
  exercises: ActiveWorkoutExerciseDraft[];
}

export interface YouTubeSearchVideo {
  videoId: string;
  title: string;
  channelName: string;
  durationLabel: string | null;
  thumbnailUrl: string;
  url: string;
  source: 'rss' | 'youtube_search' | 'api';
  /** true, wenn das Video nachweislich vom gespeicherten Vorbild/Influencer stammt. */
  isPreferredCreator?: boolean;
  matchedCreatorName?: string;
}

export interface ExercisePersonalRecord {
  exerciseKey: string;
  exerciseName: string;
  muscleGroup: MuscleGroup;
  bestWeightKg: number | null;
  bestWeightReps: number | null;
  bestEstimated1RmKg: number | null;
  bestSetVolumeKg: number | null;
  bestReps: number | null;
  bestDurationSeconds: number | null;
  achievedDate: string;
  totalCompletedSets: number;
}

export interface ExerciseProgressPoint {
  dateKey: string;
  label: string;
  maxWeightKg: number;
  estimated1RmKg: number;
  totalVolumeKg: number;
  bestReps: number;
}
