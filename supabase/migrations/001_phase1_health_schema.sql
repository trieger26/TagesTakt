-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 1 Datenbank-Schema (Supabase)
-- =============================================================================
-- Anleitung:
-- 1. Öffne dein Supabase-Projekt -> SQL Editor -> New query
-- 2. Füge den gesamten Inhalt dieser Datei ein und klicke auf "Run".
-- =============================================================================

-- Hilfsfunktion für automatische updated_at-Zeitstempel
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. Tabelle: health_profiles (Persönliche Eckdaten & wissenschaftliche Ziele)
-- -----------------------------------------------------------------------------
create table if not exists public.health_profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null default '',
  biological_sex text not null check (biological_sex in ('male', 'female')),
  birth_date date not null,
  height_cm numeric(5, 1) not null check (height_cm between 100 and 250),
  start_weight_kg numeric(5, 2) not null check (start_weight_kg between 30 and 350),
  target_weight_kg numeric(5, 2) not null check (target_weight_kg between 30 and 350),
  activity_level text not null default 'sedentary' check (
    activity_level in ('sedentary', 'lightly_active', 'moderately_active', 'very_active')
  ),
  bmr_formula text not null default 'mifflin_st_jeor' check (
    bmr_formula in ('mifflin_st_jeor', 'katch_mcardle')
  ),
  daily_deficit_kcal integer not null default 400 check (daily_deficit_kcal between -1000 and 1200),
  protein_g_per_kg numeric(3, 2) not null default 1.80 check (protein_g_per_kg between 0.8 and 3.0),
  fat_g_per_kg numeric(3, 2) not null default 0.85 check (fat_g_per_kg between 0.5 and 2.0),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_health_profiles_updated_at on public.health_profiles;
create trigger trg_health_profiles_updated_at
before update on public.health_profiles
for each row execute function public.set_updated_at();

alter table public.health_profiles enable row level security;

drop policy if exists "health_profiles_select_own" on public.health_profiles;
create policy "health_profiles_select_own"
on public.health_profiles for select
using (auth.uid() = user_id);

drop policy if exists "health_profiles_insert_own" on public.health_profiles;
create policy "health_profiles_insert_own"
on public.health_profiles for insert
with check (auth.uid() = user_id);

drop policy if exists "health_profiles_update_own" on public.health_profiles;
create policy "health_profiles_update_own"
on public.health_profiles for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "health_profiles_delete_own" on public.health_profiles;
create policy "health_profiles_delete_own"
on public.health_profiles for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 2. Tabelle: body_measurements (Vollständiges RENPHO-Health-Waagenprofil)
-- -----------------------------------------------------------------------------
create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  measured_at timestamptz not null,
  source text not null default 'manual' check (source in ('manual', 'renpho_csv', 'voice')),
  weight_kg numeric(5, 2) not null check (weight_kg between 30 and 350),
  bmi numeric(4, 1),
  body_fat_pct numeric(4, 1),
  fat_free_mass_kg numeric(5, 2),
  subcutaneous_fat_pct numeric(4, 1),
  visceral_fat numeric(4, 1),
  body_water_pct numeric(4, 1),
  skeletal_muscle_pct numeric(4, 1),
  muscle_mass_kg numeric(5, 2),
  bone_mass_kg numeric(4, 2),
  protein_pct numeric(4, 1),
  bmr_kcal integer,
  metabolic_age integer,
  notes text,
  raw_data jsonb,
  created_at timestamptz not null default now(),
  constraint body_measurements_user_time_unique unique (user_id, measured_at)
);

create index if not exists idx_body_measurements_user_time
on public.body_measurements (user_id, measured_at desc);

alter table public.body_measurements enable row level security;

drop policy if exists "body_measurements_select_own" on public.body_measurements;
create policy "body_measurements_select_own"
on public.body_measurements for select
using (auth.uid() = user_id);

drop policy if exists "body_measurements_insert_own" on public.body_measurements;
create policy "body_measurements_insert_own"
on public.body_measurements for insert
with check (auth.uid() = user_id);

drop policy if exists "body_measurements_update_own" on public.body_measurements;
create policy "body_measurements_update_own"
on public.body_measurements for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "body_measurements_delete_own" on public.body_measurements;
create policy "body_measurements_delete_own"
on public.body_measurements for delete
using (auth.uid() = user_id);
