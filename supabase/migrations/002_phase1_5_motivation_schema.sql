-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 1.5 Motivations-Abteilung
-- (Fortschrittsfotos mit privatem Storage + Vorbilder-/Influencer-Board)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tabelle: progress_photos (Private Fortschrittsfotos mit RENPHO-Kontext)
-- -----------------------------------------------------------------------------
create table if not exists public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  storage_path text not null,
  taken_at timestamptz not null default now(),
  pose text not null default 'front' check (pose in ('front', 'side', 'back', 'other')),
  weight_kg numeric(5, 2) check (weight_kg is null or weight_kg between 30 and 350),
  body_fat_pct numeric(4, 1) check (body_fat_pct is null or body_fat_pct between 3 and 70),
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_progress_photos_user_time
on public.progress_photos (user_id, taken_at desc);

alter table public.progress_photos enable row level security;

drop policy if exists "progress_photos_select_own" on public.progress_photos;
create policy "progress_photos_select_own"
on public.progress_photos for select
using (auth.uid() = user_id);

drop policy if exists "progress_photos_insert_own" on public.progress_photos;
create policy "progress_photos_insert_own"
on public.progress_photos for insert
with check (auth.uid() = user_id);

drop policy if exists "progress_photos_update_own" on public.progress_photos;
create policy "progress_photos_update_own"
on public.progress_photos for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "progress_photos_delete_own" on public.progress_photos;
create policy "progress_photos_delete_own"
on public.progress_photos for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 2. Tabelle: motivation_links (Influencer, Kanäle & Motivations-Vorbilder)
-- -----------------------------------------------------------------------------
create table if not exists public.motivation_links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  creator_name text not null default '',
  platform text not null default 'other' check (
    platform in ('youtube', 'instagram', 'tiktok', 'website', 'other')
  ),
  url text not null,
  category text not null default 'transformation' check (
    category in ('transformation', 'workout', 'nutrition', 'mindset')
  ),
  why_it_motivates text,
  thumbnail_url text,
  is_pinned boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_motivation_links_user_created
on public.motivation_links (user_id, created_at desc);

alter table public.motivation_links enable row level security;

drop policy if exists "motivation_links_select_own" on public.motivation_links;
create policy "motivation_links_select_own"
on public.motivation_links for select
using (auth.uid() = user_id);

drop policy if exists "motivation_links_insert_own" on public.motivation_links;
create policy "motivation_links_insert_own"
on public.motivation_links for insert
with check (auth.uid() = user_id);

drop policy if exists "motivation_links_update_own" on public.motivation_links;
create policy "motivation_links_update_own"
on public.motivation_links for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "motivation_links_delete_own" on public.motivation_links;
create policy "motivation_links_delete_own"
on public.motivation_links for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. Privater Supabase Storage Bucket für Fortschrittsfotos (nur eigenes Konto)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'progress-photos',
  'progress-photos',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "progress_photos_storage_select_own" on storage.objects;
create policy "progress_photos_storage_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'progress-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "progress_photos_storage_insert_own" on storage.objects;
create policy "progress_photos_storage_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'progress-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "progress_photos_storage_update_own" on storage.objects;
create policy "progress_photos_storage_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'progress-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "progress_photos_storage_delete_own" on storage.objects;
create policy "progress_photos_storage_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'progress-photos'
  and (storage.foldername(name))[1] = auth.uid()::text
);
