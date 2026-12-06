-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 3.5 Datenbank-Schema (Supabase)
-- ("Wirklich gegessen" – Tatsächliches Ernährungstagebuch mit Kalorien-Countdown,
--  1-Klick-Übernahme aus dem Wochenplan, Spracheingabe & Foto-Kalorienschätzung)
-- =============================================================================
-- Anleitung:
-- 1. Öffne dein Supabase-Projekt -> SQL Editor -> New query
-- 2. Füge den gesamten Inhalt dieser Datei ein und klicke auf "Run".
-- Hinweis: Fotos nutzen den bestehenden privaten Storage-Bucket `recipe-images`
-- unter `<user_id>/food-logs/<timestamp>-<uuid>.jpg` (bereits durch RLS geschützt).
-- =============================================================================

create table if not exists public.food_log_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  log_date date not null,
  meal_slot text not null default 'snack' check (
    meal_slot in ('breakfast', 'lunch', 'dinner', 'dessert', 'snack')
  ),
  title text not null,
  servings numeric(4, 2) not null default 1 check (servings > 0 and servings <= 20),
  calories_kcal integer not null default 0 check (calories_kcal between 0 and 8000),
  protein_g numeric(5, 1) not null default 0 check (protein_g between 0 and 500),
  carbs_g numeric(5, 1) not null default 0 check (carbs_g between 0 and 800),
  fat_g numeric(5, 1) not null default 0 check (fat_g between 0 and 400),
  source text not null default 'manual' check (
    source in ('planned', 'manual', 'voice', 'photo')
  ),
  occasion text not null default 'regular' check (
    occasion in ('regular', 'spontaneous', 'invitation', 'craving')
  ),
  meal_plan_entry_id uuid references public.meal_plan_entries (id) on delete set null,
  recipe_id uuid references public.recipes (id) on delete set null,
  image_path text,
  notes text,
  logged_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_food_log_entries_user_date
on public.food_log_entries (user_id, log_date desc, logged_at desc);

drop trigger if exists trg_food_log_entries_updated_at on public.food_log_entries;
create trigger trg_food_log_entries_updated_at
before update on public.food_log_entries
for each row execute function public.set_updated_at();

alter table public.food_log_entries enable row level security;

drop policy if exists "food_log_entries_select_own" on public.food_log_entries;
create policy "food_log_entries_select_own"
on public.food_log_entries for select
using (auth.uid() = user_id);

drop policy if exists "food_log_entries_insert_own" on public.food_log_entries;
create policy "food_log_entries_insert_own"
on public.food_log_entries for insert
with check (auth.uid() = user_id);

drop policy if exists "food_log_entries_update_own" on public.food_log_entries;
create policy "food_log_entries_update_own"
on public.food_log_entries for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "food_log_entries_delete_own" on public.food_log_entries;
create policy "food_log_entries_delete_own"
on public.food_log_entries for delete
using (auth.uid() = user_id);
