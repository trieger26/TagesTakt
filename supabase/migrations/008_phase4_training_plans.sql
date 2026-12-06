-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 4 Datenbank-Schema (Supabase)
-- (Trainingspläne, Übungs-Bibliothek & Ausführungsvideos, Live-Workout-Sessions,
--  Satz-Notation inkl. Sprach-Zähler & Trainings-Playlists mit Lautstärke-Balance)
-- =============================================================================
-- Anleitung:
-- 1. Öffne dein Supabase-Projekt -> SQL Editor -> New query
-- 2. Füge den gesamten Inhalt dieser Datei ein und klicke auf "Run".
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tabelle: workout_playlists (Trainings-Playlists mit Pro-Song-Lautstärke)
-- -----------------------------------------------------------------------------
create table if not exists public.workout_playlists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  description text,
  external_url text, -- optionaler Spotify / YouTube Music Link
  master_volume integer not null default 80 check (master_volume between 0 and 100),
  auto_duck_on_voice boolean not null default true,
  tracks jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workout_playlists_user
on public.workout_playlists (user_id, created_at desc);

drop trigger if exists trg_workout_playlists_updated_at on public.workout_playlists;
create trigger trg_workout_playlists_updated_at
before update on public.workout_playlists
for each row execute function public.set_updated_at();

alter table public.workout_playlists enable row level security;

drop policy if exists "workout_playlists_select_own" on public.workout_playlists;
create policy "workout_playlists_select_own"
on public.workout_playlists for select
using (auth.uid() = user_id);

drop policy if exists "workout_playlists_insert_own" on public.workout_playlists;
create policy "workout_playlists_insert_own"
on public.workout_playlists for insert
with check (auth.uid() = user_id);

drop policy if exists "workout_playlists_update_own" on public.workout_playlists;
create policy "workout_playlists_update_own"
on public.workout_playlists for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "workout_playlists_delete_own" on public.workout_playlists;
create policy "workout_playlists_delete_own"
on public.workout_playlists for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 2. Tabelle: training_exercises (eigene Übungen & Video/Notiz-Overrides für Basis-Übungen)
-- -----------------------------------------------------------------------------
create table if not exists public.training_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  builtin_key text, -- wenn gesetzt, speichert dies Video/Tipps für eine integrierte Übung
  name text not null,
  muscle_group text not null default 'full_body' check (
    muscle_group in (
      'chest', 'back', 'legs', 'shoulders', 'arms', 'core', 'cardio', 'full_body', 'mobility'
    )
  ),
  secondary_muscles text[] not null default '{}',
  equipment text not null default 'machine' check (
    equipment in (
      'machine', 'barbell', 'dumbbell', 'cable', 'bodyweight', 'bands', 'kettlebell', 'cardio_machine', 'other'
    )
  ),
  location text not null default 'gym' check (location in ('gym', 'home', 'both')),
  tracking_type text not null default 'weight_reps' check (
    tracking_type in ('weight_reps', 'bodyweight_reps', 'duration', 'distance_duration')
  ),
  default_met numeric(4, 1) not null default 5.0 check (default_met between 1.5 and 20.0),
  cues text[] not null default '{}',
  common_mistakes text[] not null default '{}',
  video_url text,
  video_creator text,
  video_start_seconds integer not null default 0 check (video_start_seconds between 0 and 7200),
  illustration_key text not null default 'full_body',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_training_exercises_user
on public.training_exercises (user_id, muscle_group);

create unique index if not exists idx_training_exercises_user_builtin
on public.training_exercises (user_id, builtin_key)
where builtin_key is not null;

drop trigger if exists trg_training_exercises_updated_at on public.training_exercises;
create trigger trg_training_exercises_updated_at
before update on public.training_exercises
for each row execute function public.set_updated_at();

alter table public.training_exercises enable row level security;

drop policy if exists "training_exercises_select_own" on public.training_exercises;
create policy "training_exercises_select_own"
on public.training_exercises for select
using (auth.uid() = user_id);

drop policy if exists "training_exercises_insert_own" on public.training_exercises;
create policy "training_exercises_insert_own"
on public.training_exercises for insert
with check (auth.uid() = user_id);

drop policy if exists "training_exercises_update_own" on public.training_exercises;
create policy "training_exercises_update_own"
on public.training_exercises for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "training_exercises_delete_own" on public.training_exercises;
create policy "training_exercises_delete_own"
on public.training_exercises for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. Tabelle: training_plans (Trainingspläne inkl. Gym/Home & Playlist-Verknüpfung)
-- -----------------------------------------------------------------------------
create table if not exists public.training_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text,
  location text not null default 'gym' check (location in ('gym', 'home', 'both')),
  available_equipment text[] not null default '{}',
  focus_tag text not null default 'Ganzkörper',
  scheduled_weekdays smallint[] not null default '{}', -- ISO: 1=Mo .. 7=So
  estimated_duration_minutes integer not null default 50 check (estimated_duration_minutes between 5 and 300),
  default_met numeric(4, 1) not null default 5.0 check (default_met between 1.5 and 20.0),
  playlist_id uuid references public.workout_playlists (id) on delete set null,
  external_music_url text,
  is_archived boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_training_plans_user
on public.training_plans (user_id, is_archived, sort_order);

drop trigger if exists trg_training_plans_updated_at on public.training_plans;
create trigger trg_training_plans_updated_at
before update on public.training_plans
for each row execute function public.set_updated_at();

alter table public.training_plans enable row level security;

drop policy if exists "training_plans_select_own" on public.training_plans;
create policy "training_plans_select_own"
on public.training_plans for select
using (auth.uid() = user_id);

drop policy if exists "training_plans_insert_own" on public.training_plans;
create policy "training_plans_insert_own"
on public.training_plans for insert
with check (auth.uid() = user_id);

drop policy if exists "training_plans_update_own" on public.training_plans;
create policy "training_plans_update_own"
on public.training_plans for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "training_plans_delete_own" on public.training_plans;
create policy "training_plans_delete_own"
on public.training_plans for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. Tabelle: training_plan_exercises (Übungen & Vorgaben innerhalb eines Plans)
-- -----------------------------------------------------------------------------
create table if not exists public.training_plan_exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid not null references public.training_plans (id) on delete cascade,
  exercise_key text not null, -- z. B. "builtin:bench_press" oder "custom:<uuid>"
  exercise_name text not null,
  muscle_group text not null default 'full_body',
  equipment text not null default 'machine',
  tracking_type text not null default 'weight_reps' check (
    tracking_type in ('weight_reps', 'bodyweight_reps', 'duration', 'distance_duration')
  ),
  sort_order integer not null default 0,
  target_sets integer not null default 3 check (target_sets between 1 and 20),
  target_weight_kg numeric(6, 2) check (target_weight_kg is null or target_weight_kg between 0 and 1000),
  target_reps_min integer check (target_reps_min is null or target_reps_min between 1 and 200),
  target_reps_max integer check (target_reps_max is null or target_reps_max between 1 and 200),
  target_duration_seconds integer check (target_duration_seconds is null or target_duration_seconds between 5 and 7200),
  rest_seconds integer not null default 90 check (rest_seconds between 10 and 600),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_training_plan_exercises_plan
on public.training_plan_exercises (user_id, plan_id, sort_order);

drop trigger if exists trg_training_plan_exercises_updated_at on public.training_plan_exercises;
create trigger trg_training_plan_exercises_updated_at
before update on public.training_plan_exercises
for each row execute function public.set_updated_at();

alter table public.training_plan_exercises enable row level security;

drop policy if exists "training_plan_exercises_select_own" on public.training_plan_exercises;
create policy "training_plan_exercises_select_own"
on public.training_plan_exercises for select
using (auth.uid() = user_id);

drop policy if exists "training_plan_exercises_insert_own" on public.training_plan_exercises;
create policy "training_plan_exercises_insert_own"
on public.training_plan_exercises for insert
with check (auth.uid() = user_id);

drop policy if exists "training_plan_exercises_update_own" on public.training_plan_exercises;
create policy "training_plan_exercises_update_own"
on public.training_plan_exercises for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "training_plan_exercises_delete_own" on public.training_plan_exercises;
create policy "training_plan_exercises_delete_own"
on public.training_plan_exercises for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. Tabelle: workout_sessions (abgeschlossene Trainingseinheiten)
-- -----------------------------------------------------------------------------
create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_id uuid references public.training_plans (id) on delete set null,
  plan_title text not null,
  session_date date not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz not null default now(),
  duration_minutes integer not null default 45 check (duration_minutes between 1 and 600),
  location text not null default 'gym' check (location in ('gym', 'home', 'both')),
  met_value numeric(4, 1) not null default 5.0 check (met_value between 1.5 and 20.0),
  calories_burned_kcal integer not null default 0 check (calories_burned_kcal between 0 and 5000),
  total_sets integer not null default 0 check (total_sets >= 0),
  total_reps integer not null default 0 check (total_reps >= 0),
  total_volume_kg numeric(10, 1) not null default 0 check (total_volume_kg >= 0),
  feeling_rating smallint check (feeling_rating is null or feeling_rating between 1 and 5),
  notes text,
  calendar_event_id uuid references public.calendar_events (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workout_sessions_user_date
on public.workout_sessions (user_id, session_date desc, finished_at desc);

drop trigger if exists trg_workout_sessions_updated_at on public.workout_sessions;
create trigger trg_workout_sessions_updated_at
before update on public.workout_sessions
for each row execute function public.set_updated_at();

alter table public.workout_sessions enable row level security;

drop policy if exists "workout_sessions_select_own" on public.workout_sessions;
create policy "workout_sessions_select_own"
on public.workout_sessions for select
using (auth.uid() = user_id);

drop policy if exists "workout_sessions_insert_own" on public.workout_sessions;
create policy "workout_sessions_insert_own"
on public.workout_sessions for insert
with check (auth.uid() = user_id);

drop policy if exists "workout_sessions_update_own" on public.workout_sessions;
create policy "workout_sessions_update_own"
on public.workout_sessions for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "workout_sessions_delete_own" on public.workout_sessions;
create policy "workout_sessions_delete_own"
on public.workout_sessions for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 6. Tabelle: workout_set_logs (einzelne notierte Sätze pro Training)
-- -----------------------------------------------------------------------------
create table if not exists public.workout_set_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  session_id uuid not null references public.workout_sessions (id) on delete cascade,
  exercise_key text not null,
  exercise_name text not null,
  muscle_group text not null default 'full_body',
  set_number integer not null default 1 check (set_number between 1 and 30),
  weight_kg numeric(6, 2) check (weight_kg is null or weight_kg between 0 and 1000),
  reps integer check (reps is null or reps between 0 and 500),
  duration_seconds integer check (duration_seconds is null or duration_seconds between 0 and 14400),
  distance_km numeric(6, 2) check (distance_km is null or distance_km between 0 and 500),
  is_warmup boolean not null default false,
  completed boolean not null default true,
  logged_via text not null default 'touch' check (logged_via in ('touch', 'voice_count', 'voice_dictation')),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_set_logs_session
on public.workout_set_logs (user_id, session_id, exercise_key, set_number);

create index if not exists idx_workout_set_logs_exercise
on public.workout_set_logs (user_id, exercise_key, created_at desc);

alter table public.workout_set_logs enable row level security;

drop policy if exists "workout_set_logs_select_own" on public.workout_set_logs;
create policy "workout_set_logs_select_own"
on public.workout_set_logs for select
using (auth.uid() = user_id);

drop policy if exists "workout_set_logs_insert_own" on public.workout_set_logs;
create policy "workout_set_logs_insert_own"
on public.workout_set_logs for insert
with check (auth.uid() = user_id);

drop policy if exists "workout_set_logs_update_own" on public.workout_set_logs;
create policy "workout_set_logs_update_own"
on public.workout_set_logs for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "workout_set_logs_delete_own" on public.workout_set_logs;
create policy "workout_set_logs_delete_own"
on public.workout_set_logs for delete
using (auth.uid() = user_id);

-- Falls 008 bereits einmal vorher ausgeführt wurde: Spalte target_weight_kg sicher ergänzen
alter table public.training_plan_exercises
  add column if not exists target_weight_kg numeric(6, 2)
  check (target_weight_kg is null or target_weight_kg between 0 and 1000);

-- Supabase PostgREST Schema-Cache sofort neu laden
notify pgrst, 'reload schema';
