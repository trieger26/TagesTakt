-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 2 Datenbank-Schema (Supabase)
-- (Tagesplan mit 4 Farbkategorien, Sport-MET, Wiederholungen, Google-Sync,
--  Morgen- & Tagesroutinen mit Streak-Historie)
-- =============================================================================
-- Anleitung:
-- 1. Öffne dein Supabase-Projekt -> SQL Editor -> New query
-- 2. Füge den gesamten Inhalt dieser Datei ein und klicke auf "Run".
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tabelle: calendar_events (Tagestermine & Sporteinheiten inkl. Google-Sync)
-- -----------------------------------------------------------------------------
create table if not exists public.calendar_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  category text not null default 'other' check (
    category in ('sport', 'work', 'nutrition', 'other')
  ),
  event_date date not null,
  start_time text, -- HH:MM (24h), null = ganztägig / flexibel
  end_time text,   -- HH:MM (24h)
  duration_minutes integer not null default 60 check (duration_minutes between 5 and 1440),
  recurrence_type text not null default 'once' check (
    recurrence_type in ('once', 'daily', 'weekly', 'monthly')
  ),
  recurrence_weekdays smallint[] not null default '{}', -- ISO: 1=Mo .. 7=So
  recurrence_end_date date,
  excluded_dates text[] not null default '{}',  -- YYYY-MM-DD (übersprungene Einzeltermine)
  completed_dates text[] not null default '{}', -- YYYY-MM-DD (erledigte Tage)
  sport_activity_id text,
  met_value numeric(4, 1) check (met_value is null or met_value between 1.0 and 25.0),
  calories_override integer check (calories_override is null or calories_override between 0 and 5000),
  notes text,
  sync_to_google boolean not null default true,
  google_event_id text,
  google_calendar_id text not null default 'primary',
  last_synced_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_calendar_events_user_date
on public.calendar_events (user_id, event_date);

create unique index if not exists idx_calendar_events_user_google_id
on public.calendar_events (user_id, google_event_id)
where google_event_id is not null;

drop trigger if exists trg_calendar_events_updated_at on public.calendar_events;
create trigger trg_calendar_events_updated_at
before update on public.calendar_events
for each row execute function public.set_updated_at();

alter table public.calendar_events enable row level security;

drop policy if exists "calendar_events_select_own" on public.calendar_events;
create policy "calendar_events_select_own"
on public.calendar_events for select
using (auth.uid() = user_id);

drop policy if exists "calendar_events_insert_own" on public.calendar_events;
create policy "calendar_events_insert_own"
on public.calendar_events for insert
with check (auth.uid() = user_id);

drop policy if exists "calendar_events_update_own" on public.calendar_events;
create policy "calendar_events_update_own"
on public.calendar_events for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "calendar_events_delete_own" on public.calendar_events;
create policy "calendar_events_delete_own"
on public.calendar_events for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 2. Tabelle: routines (Morgen- & Tagesroutinen – nur in TagesTakt)
-- -----------------------------------------------------------------------------
create table if not exists public.routines (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  time_block text not null default 'morning' check (
    time_block in ('morning', 'midday', 'evening', 'flexible')
  ),
  preferred_time text, -- optional HH:MM
  duration_minutes integer check (duration_minutes is null or duration_minutes between 1 and 240),
  recurrence_type text not null default 'daily' check (
    recurrence_type in ('once', 'daily', 'weekly', 'monthly')
  ),
  recurrence_weekdays smallint[] not null default '{}', -- ISO: 1=Mo .. 7=So
  start_date date not null default current_date,
  notes text,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_routines_user_active
on public.routines (user_id, is_active, sort_order);

drop trigger if exists trg_routines_updated_at on public.routines;
create trigger trg_routines_updated_at
before update on public.routines
for each row execute function public.set_updated_at();

alter table public.routines enable row level security;

drop policy if exists "routines_select_own" on public.routines;
create policy "routines_select_own"
on public.routines for select
using (auth.uid() = user_id);

drop policy if exists "routines_insert_own" on public.routines;
create policy "routines_insert_own"
on public.routines for insert
with check (auth.uid() = user_id);

drop policy if exists "routines_update_own" on public.routines;
create policy "routines_update_own"
on public.routines for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "routines_delete_own" on public.routines;
create policy "routines_delete_own"
on public.routines for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. Tabelle: routine_completions (Abhak-Historie für Routine-Streaks)
-- -----------------------------------------------------------------------------
create table if not exists public.routine_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  routine_id uuid not null references public.routines (id) on delete cascade,
  completed_date date not null,
  created_at timestamptz not null default now(),
  constraint routine_completions_unique unique (routine_id, completed_date)
);

create index if not exists idx_routine_completions_user_date
on public.routine_completions (user_id, completed_date desc);

alter table public.routine_completions enable row level security;

drop policy if exists "routine_completions_select_own" on public.routine_completions;
create policy "routine_completions_select_own"
on public.routine_completions for select
using (auth.uid() = user_id);

drop policy if exists "routine_completions_insert_own" on public.routine_completions;
create policy "routine_completions_insert_own"
on public.routine_completions for insert
with check (auth.uid() = user_id);

drop policy if exists "routine_completions_delete_own" on public.routine_completions;
create policy "routine_completions_delete_own"
on public.routine_completions for delete
using (auth.uid() = user_id);
