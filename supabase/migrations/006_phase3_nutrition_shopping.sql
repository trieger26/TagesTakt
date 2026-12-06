-- =============================================================================
-- TagesTakt – Gesundheitsorganisation: Phase 3 Datenbank-Schema (Supabase)
-- (Ernährungsprofil & Guilty Pleasures, Kochbuch mit Rezeptbildern,
--  Food-Trend-Feedback, Wochen-Mahlzeitenplaner, Einkaufsliste "Was & Wo"
--  & Wochenangebote für den Supermarkt-Spar-Optimierer)
-- =============================================================================
-- Anleitung:
-- 1. Öffne dein Supabase-Projekt -> SQL Editor -> New query
-- 2. Füge den gesamten Inhalt dieser Datei ein und klicke auf "Run".
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. Tabelle: nutrition_preferences (Vorlieben, No-Gos, Guilty Pleasures, Märkte)
-- -----------------------------------------------------------------------------
create table if not exists public.nutrition_preferences (
  user_id uuid primary key references auth.users (id) on delete cascade,
  diet_style text not null default 'balanced' check (
    diet_style in (
      'balanced',
      'high_protein',
      'low_carb',
      'mediterranean',
      'vegetarian',
      'vegan',
      'flexitarian'
    )
  ),
  liked_foods text[] not null default '{}',
  disliked_foods text[] not null default '{}',
  guilty_pleasures text[] not null default '{}',
  guilty_pleasure_note text,
  preferred_stores text[] not null default array['Penny', 'Aldi', 'Rewe', 'Lidl'],
  max_stores_preference smallint not null default 2 check (max_stores_preference between 1 and 6),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_nutrition_preferences_updated_at on public.nutrition_preferences;
create trigger trg_nutrition_preferences_updated_at
before update on public.nutrition_preferences
for each row execute function public.set_updated_at();

alter table public.nutrition_preferences enable row level security;

drop policy if exists "nutrition_preferences_select_own" on public.nutrition_preferences;
create policy "nutrition_preferences_select_own"
on public.nutrition_preferences for select
using (auth.uid() = user_id);

drop policy if exists "nutrition_preferences_insert_own" on public.nutrition_preferences;
create policy "nutrition_preferences_insert_own"
on public.nutrition_preferences for insert
with check (auth.uid() = user_id);

drop policy if exists "nutrition_preferences_update_own" on public.nutrition_preferences;
create policy "nutrition_preferences_update_own"
on public.nutrition_preferences for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "nutrition_preferences_delete_own" on public.nutrition_preferences;
create policy "nutrition_preferences_delete_own"
on public.nutrition_preferences for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 2. Tabelle: recipes (Eigenes Kochbuch inkl. Nährwerte, Zutaten & Bewertung)
-- -----------------------------------------------------------------------------
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  description text,
  category text not null default 'main' check (
    category in ('breakfast', 'lunch', 'dinner', 'main', 'dessert', 'snack')
  ),
  servings numeric(4, 1) not null default 2 check (servings > 0 and servings <= 20),
  prep_minutes integer check (prep_minutes is null or prep_minutes between 1 and 480),
  calories_kcal integer not null default 0 check (calories_kcal between 0 and 5000),
  protein_g numeric(5, 1) not null default 0 check (protein_g between 0 and 500),
  carbs_g numeric(5, 1) not null default 0 check (carbs_g between 0 and 800),
  fat_g numeric(5, 1) not null default 0 check (fat_g between 0 and 400),
  ingredients jsonb not null default '[]'::jsonb check (jsonb_typeof(ingredients) = 'array'),
  instructions text,
  image_path text,
  rating text check (rating is null or rating in ('favorite', 'good', 'skip')),
  taste_notes text,
  rated_at timestamptz,
  source_trend_id text,
  is_guilty_pleasure boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_recipes_user_created
on public.recipes (user_id, created_at desc);

drop trigger if exists trg_recipes_updated_at on public.recipes;
create trigger trg_recipes_updated_at
before update on public.recipes
for each row execute function public.set_updated_at();

alter table public.recipes enable row level security;

drop policy if exists "recipes_select_own" on public.recipes;
create policy "recipes_select_own"
on public.recipes for select
using (auth.uid() = user_id);

drop policy if exists "recipes_insert_own" on public.recipes;
create policy "recipes_insert_own"
on public.recipes for insert
with check (auth.uid() = user_id);

drop policy if exists "recipes_update_own" on public.recipes;
create policy "recipes_update_own"
on public.recipes for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "recipes_delete_own" on public.recipes;
create policy "recipes_delete_own"
on public.recipes for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 3. Tabelle: trend_feedback (Bewertungen für Social-Media-Food-Trends)
-- -----------------------------------------------------------------------------
create table if not exists public.trend_feedback (
  user_id uuid not null references auth.users (id) on delete cascade,
  trend_id text not null,
  status text not null check (status in ('saved', 'liked', 'disliked')),
  notes text,
  updated_at timestamptz not null default now(),
  primary key (user_id, trend_id)
);

drop trigger if exists trg_trend_feedback_updated_at on public.trend_feedback;
create trigger trg_trend_feedback_updated_at
before update on public.trend_feedback
for each row execute function public.set_updated_at();

alter table public.trend_feedback enable row level security;

drop policy if exists "trend_feedback_select_own" on public.trend_feedback;
create policy "trend_feedback_select_own"
on public.trend_feedback for select
using (auth.uid() = user_id);

drop policy if exists "trend_feedback_insert_own" on public.trend_feedback;
create policy "trend_feedback_insert_own"
on public.trend_feedback for insert
with check (auth.uid() = user_id);

drop policy if exists "trend_feedback_update_own" on public.trend_feedback;
create policy "trend_feedback_update_own"
on public.trend_feedback for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "trend_feedback_delete_own" on public.trend_feedback;
create policy "trend_feedback_delete_own"
on public.trend_feedback for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 4. Tabelle: meal_plan_entries (Wochen- & Wochenend-Mahlzeitenplaner)
-- -----------------------------------------------------------------------------
create table if not exists public.meal_plan_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  plan_date date not null,
  meal_slot text not null default 'lunch' check (
    meal_slot in ('breakfast', 'lunch', 'dinner', 'dessert', 'snack')
  ),
  recipe_id uuid references public.recipes (id) on delete set null,
  title text not null,
  servings numeric(4, 2) not null default 1 check (servings > 0 and servings <= 20),
  calories_kcal integer not null default 0 check (calories_kcal between 0 and 5000),
  protein_g numeric(5, 1) not null default 0 check (protein_g between 0 and 500),
  carbs_g numeric(5, 1) not null default 0 check (carbs_g between 0 and 800),
  fat_g numeric(5, 1) not null default 0 check (fat_g between 0 and 400),
  is_consumed boolean not null default false,
  is_guilty_pleasure boolean not null default false,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_meal_plan_entries_user_date
on public.meal_plan_entries (user_id, plan_date);

drop trigger if exists trg_meal_plan_entries_updated_at on public.meal_plan_entries;
create trigger trg_meal_plan_entries_updated_at
before update on public.meal_plan_entries
for each row execute function public.set_updated_at();

alter table public.meal_plan_entries enable row level security;

drop policy if exists "meal_plan_entries_select_own" on public.meal_plan_entries;
create policy "meal_plan_entries_select_own"
on public.meal_plan_entries for select
using (auth.uid() = user_id);

drop policy if exists "meal_plan_entries_insert_own" on public.meal_plan_entries;
create policy "meal_plan_entries_insert_own"
on public.meal_plan_entries for insert
with check (auth.uid() = user_id);

drop policy if exists "meal_plan_entries_update_own" on public.meal_plan_entries;
create policy "meal_plan_entries_update_own"
on public.meal_plan_entries for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "meal_plan_entries_delete_own" on public.meal_plan_entries;
create policy "meal_plan_entries_delete_own"
on public.meal_plan_entries for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 5. Tabelle: shopping_list_items (Einkaufsliste "Was & Wo")
-- -----------------------------------------------------------------------------
create table if not exists public.shopping_list_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  amount numeric(8, 2) check (amount is null or amount >= 0),
  unit text not null default '',
  store text not null default 'Sonstiges',
  estimated_price_eur numeric(7, 2) check (estimated_price_eur is null or estimated_price_eur >= 0),
  is_checked boolean not null default false,
  source_week_start date,
  recipe_titles text[] not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_shopping_list_items_user_store
on public.shopping_list_items (user_id, is_checked, store);

drop trigger if exists trg_shopping_list_items_updated_at on public.shopping_list_items;
create trigger trg_shopping_list_items_updated_at
before update on public.shopping_list_items
for each row execute function public.set_updated_at();

alter table public.shopping_list_items enable row level security;

drop policy if exists "shopping_list_items_select_own" on public.shopping_list_items;
create policy "shopping_list_items_select_own"
on public.shopping_list_items for select
using (auth.uid() = user_id);

drop policy if exists "shopping_list_items_insert_own" on public.shopping_list_items;
create policy "shopping_list_items_insert_own"
on public.shopping_list_items for insert
with check (auth.uid() = user_id);

drop policy if exists "shopping_list_items_update_own" on public.shopping_list_items;
create policy "shopping_list_items_update_own"
on public.shopping_list_items for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "shopping_list_items_delete_own" on public.shopping_list_items;
create policy "shopping_list_items_delete_own"
on public.shopping_list_items for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 6. Tabelle: store_weekly_deals (Eigene Prospekt-Wochenangebote pro Markt)
-- -----------------------------------------------------------------------------
create table if not exists public.store_weekly_deals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  store text not null,
  item_name text not null,
  price_eur numeric(6, 2) not null check (price_eur > 0 and price_eur <= 500),
  regular_price_eur numeric(6, 2) check (regular_price_eur is null or regular_price_eur > 0),
  unit_label text not null default '',
  valid_until date,
  created_at timestamptz not null default now()
);

create index if not exists idx_store_weekly_deals_user_store
on public.store_weekly_deals (user_id, store);

alter table public.store_weekly_deals enable row level security;

drop policy if exists "store_weekly_deals_select_own" on public.store_weekly_deals;
create policy "store_weekly_deals_select_own"
on public.store_weekly_deals for select
using (auth.uid() = user_id);

drop policy if exists "store_weekly_deals_insert_own" on public.store_weekly_deals;
create policy "store_weekly_deals_insert_own"
on public.store_weekly_deals for insert
with check (auth.uid() = user_id);

drop policy if exists "store_weekly_deals_update_own" on public.store_weekly_deals;
create policy "store_weekly_deals_update_own"
on public.store_weekly_deals for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

drop policy if exists "store_weekly_deals_delete_own" on public.store_weekly_deals;
create policy "store_weekly_deals_delete_own"
on public.store_weekly_deals for delete
using (auth.uid() = user_id);

-- -----------------------------------------------------------------------------
-- 7. Privater Supabase Storage Bucket für Rezeptbilder (nur eigenes Konto)
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'recipe-images',
  'recipe-images',
  false,
  10485760,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

drop policy if exists "recipe_images_storage_select_own" on storage.objects;
create policy "recipe_images_storage_select_own"
on storage.objects for select
to authenticated
using (
  bucket_id = 'recipe-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "recipe_images_storage_insert_own" on storage.objects;
create policy "recipe_images_storage_insert_own"
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'recipe-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "recipe_images_storage_update_own" on storage.objects;
create policy "recipe_images_storage_update_own"
on storage.objects for update
to authenticated
using (
  bucket_id = 'recipe-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "recipe_images_storage_delete_own" on storage.objects;
create policy "recipe_images_storage_delete_own"
on storage.objects for delete
to authenticated
using (
  bucket_id = 'recipe-images'
  and (storage.foldername(name))[1] = auth.uid()::text
);
