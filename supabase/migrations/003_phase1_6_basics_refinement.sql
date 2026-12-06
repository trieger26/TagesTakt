-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 1.6 Feinschliff Grundlagenphase
-- (Persönliches "Warum" im Profil + Ultraleichtes tägliches Basis-Check-in)
-- =============================================================================

-- 1. Persönliches "Warum" im Gesundheitsprofil
alter table public.health_profiles
add column if not exists personal_why text;

-- 2. Tägliches 2-Sekunden-Check-in (Wasser, Schlafqualität, Energie/Stimmung)
create table if not exists public.daily_checkins (
  user_id uuid not null references auth.users (id) on delete cascade,
  checkin_date date not null default current_date,
  water_ml integer not null default 0 check (water_ml between 0 and 15000),
  sleep_quality text check (sleep_quality is null or sleep_quality in ('short', 'ok', 'good')),
  mood_level text check (mood_level is null or mood_level in ('low', 'ok', 'high')),
  updated_at timestamptz not null default now(),
  primary key (user_id, checkin_date)
);

drop trigger if exists trg_daily_checkins_updated_at on public.daily_checkins;
create trigger trg_daily_checkins_updated_at
before update on public.daily_checkins
for each row execute function public.set_updated_at();

alter table public.daily_checkins enable row level security;

drop policy if exists "daily_checkins_select_own" on public.daily_checkins;
create policy "daily_checkins_select_own"
on public.daily_checkins for select
using (auth.uid() = user_id);

drop policy if exists "daily_checkins_insert_own" on public.daily_checkins;
create policy "daily_checkins_insert_own"
on public.daily_checkins for insert
with check (auth.uid() = user_id);

drop policy if exists "daily_checkins_update_own" on public.daily_checkins;
create policy "daily_checkins_update_own"
on public.daily_checkins for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "daily_checkins_delete_own" on public.daily_checkins;
create policy "daily_checkins_delete_own"
on public.daily_checkins for delete
using (auth.uid() = user_id);
