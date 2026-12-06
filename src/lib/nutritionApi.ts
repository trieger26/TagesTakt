import { supabase } from './supabase';
import { blobToBase64, compressImageToJpeg } from './imageUtils';
import { parseGeminiMealPhotoJson } from './foodLog';
import {
  buildApifyActorPayload,
  parseExternalDealsPayload,
  type LiveDealsRequest,
} from './supermarketDealsFeed';
import type {
  FoodLogEntry,
  MealPhotoAnalysisResult,
  MealPlanEntry,
  NewFoodLogEntry,
  NewMealPlanEntry,
  NewRecipe,
  NewShoppingListItem,
  NewStoreWeeklyDeal,
  NutritionPreferences,
  Recipe,
  RecipeIngredient,
  ShoppingListItem,
  StoreWeeklyDeal,
  TrendFeedback,
  TrendFeedbackStatus,
} from '../types/nutritionPlanner';

const RECIPE_IMAGE_BUCKET = 'recipe-images';
const SIGNED_URL_TTL_SECONDS = 3600;

function requireClient() {
  if (!supabase) {
    throw new Error('Supabase ist noch nicht konfiguriert.');
  }
  return supabase;
}

export function isPhase3SchemaMissingError(err: unknown): boolean {
  const code =
    err && typeof err === 'object' && 'code' in err
      ? String((err as { code?: unknown }).code ?? '')
      : '';
  const msg =
    err instanceof Error
      ? err.message
      : err && typeof err === 'object' && 'message' in err
        ? String((err as { message?: unknown }).message ?? '')
        : '';

  if (code === 'PGRST205' || code === '42P01') {
    return true;
  }

  return (
    msg.includes('Could not find the table') ||
    msg.includes('does not exist') ||
    msg.includes('schema cache')
  );
}

export function formatPhase3Error(err: unknown, fallback: string): string {
  if (isPhase3SchemaMissingError(err)) {
    return 'Die Phase-3-Tabellen fehlen noch in Supabase. Bitte führe einmalig „supabase/migrations/006_phase3_nutrition_shopping.sql“ im Supabase SQL Editor aus und lade die Seite neu.';
  }
  if (err instanceof Error && err.message) return err.message;
  if (err && typeof err === 'object' && 'message' in err) {
    const msg = String((err as { message?: unknown }).message ?? '');
    if (msg) return msg;
  }
  return fallback;
}

function normalizeStringArray(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((v) => String(v).trim()).filter(Boolean);
}

function normalizeIngredients(raw: unknown): RecipeIngredient[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, idx) => {
      if (!item || typeof item !== 'object') return null;
      const obj = item as Record<string, unknown>;
      const name = String(obj.name ?? '').trim();
      if (!name) return null;
      const amountRaw = obj.amount;
      const amount =
        amountRaw != null && amountRaw !== '' && !Number.isNaN(Number(amountRaw))
          ? Number(amountRaw)
          : null;
      return {
        id: String(obj.id ?? `ing-${idx + 1}`),
        name,
        amount,
        unit: String(obj.unit ?? '').trim(),
        store: String(obj.store ?? 'Sonstiges').trim() || 'Sonstiges',
      };
    })
    .filter((i): i is RecipeIngredient => i !== null);
}

function normalizePreferences(row: Record<string, unknown>): NutritionPreferences {
  return {
    user_id: String(row.user_id),
    diet_style: (row.diet_style as NutritionPreferences['diet_style']) ?? 'balanced',
    liked_foods: normalizeStringArray(row.liked_foods),
    disliked_foods: normalizeStringArray(row.disliked_foods),
    guilty_pleasures: normalizeStringArray(row.guilty_pleasures),
    guilty_pleasure_note: row.guilty_pleasure_note != null ? String(row.guilty_pleasure_note) : null,
    preferred_stores:
      normalizeStringArray(row.preferred_stores).length > 0
        ? normalizeStringArray(row.preferred_stores)
        : ['Penny', 'Aldi', 'Rewe', 'Lidl'],
    max_stores_preference: Number(row.max_stores_preference ?? 2),
    onboarding_completed: Boolean(row.onboarding_completed ?? false),
    created_at: row.created_at != null ? String(row.created_at) : undefined,
    updated_at: row.updated_at != null ? String(row.updated_at) : undefined,
  };
}

function normalizeRecipeRow(row: Record<string, unknown>): Recipe {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    title: String(row.title),
    description: row.description != null ? String(row.description) : null,
    category: (row.category as Recipe['category']) ?? 'main',
    servings: Number(row.servings ?? 2),
    prep_minutes: row.prep_minutes != null ? Number(row.prep_minutes) : null,
    calories_kcal: Number(row.calories_kcal ?? 0),
    protein_g: Number(row.protein_g ?? 0),
    carbs_g: Number(row.carbs_g ?? 0),
    fat_g: Number(row.fat_g ?? 0),
    ingredients: normalizeIngredients(row.ingredients),
    instructions: row.instructions != null ? String(row.instructions) : null,
    image_path: row.image_path != null ? String(row.image_path) : null,
    rating: (row.rating as Recipe['rating']) ?? null,
    taste_notes: row.taste_notes != null ? String(row.taste_notes) : null,
    rated_at: row.rated_at != null ? String(row.rated_at) : null,
    source_trend_id: row.source_trend_id != null ? String(row.source_trend_id) : null,
    is_guilty_pleasure: Boolean(row.is_guilty_pleasure ?? false),
    created_at: row.created_at != null ? String(row.created_at) : undefined,
    updated_at: row.updated_at != null ? String(row.updated_at) : undefined,
  };
}

function normalizeMealPlanRow(row: Record<string, unknown>): MealPlanEntry {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    plan_date: String(row.plan_date),
    meal_slot: (row.meal_slot as MealPlanEntry['meal_slot']) ?? 'lunch',
    recipe_id: row.recipe_id != null ? String(row.recipe_id) : null,
    title: String(row.title),
    servings: Number(row.servings ?? 1),
    calories_kcal: Number(row.calories_kcal ?? 0),
    protein_g: Number(row.protein_g ?? 0),
    carbs_g: Number(row.carbs_g ?? 0),
    fat_g: Number(row.fat_g ?? 0),
    is_consumed: Boolean(row.is_consumed ?? false),
    is_guilty_pleasure: Boolean(row.is_guilty_pleasure ?? false),
    notes: row.notes != null ? String(row.notes) : null,
    created_at: row.created_at != null ? String(row.created_at) : undefined,
    updated_at: row.updated_at != null ? String(row.updated_at) : undefined,
  };
}

function normalizeShoppingRow(row: Record<string, unknown>): ShoppingListItem {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    name: String(row.name),
    amount: row.amount != null ? Number(row.amount) : null,
    unit: String(row.unit ?? ''),
    store: String(row.store ?? 'Sonstiges') || 'Sonstiges',
    estimated_price_eur: row.estimated_price_eur != null ? Number(row.estimated_price_eur) : null,
    is_checked: Boolean(row.is_checked ?? false),
    source_week_start: row.source_week_start != null ? String(row.source_week_start) : null,
    recipe_titles: normalizeStringArray(row.recipe_titles),
    created_at: row.created_at != null ? String(row.created_at) : undefined,
    updated_at: row.updated_at != null ? String(row.updated_at) : undefined,
  };
}

function normalizeDealRow(row: Record<string, unknown>): StoreWeeklyDeal {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    store: String(row.store),
    item_name: String(row.item_name),
    price_eur: Number(row.price_eur),
    regular_price_eur: row.regular_price_eur != null ? Number(row.regular_price_eur) : null,
    unit_label: String(row.unit_label ?? ''),
    valid_until: row.valid_until != null ? String(row.valid_until) : null,
    created_at: row.created_at != null ? String(row.created_at) : undefined,
  };
}

// -----------------------------------------------------------------------------
// 1. Ernährungsprofil / Vorlieben
// -----------------------------------------------------------------------------

export async function fetchNutritionPreferences(
  userId: string,
): Promise<NutritionPreferences | null> {
  const client = requireClient();
  const { data, error } = await client
    .from('nutrition_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data ? normalizePreferences(data as Record<string, unknown>) : null;
}

export async function upsertNutritionPreferences(
  prefs: NutritionPreferences,
): Promise<NutritionPreferences> {
  const client = requireClient();
  const { data, error } = await client
    .from('nutrition_preferences')
    .upsert(
      {
        user_id: prefs.user_id,
        diet_style: prefs.diet_style,
        liked_foods: prefs.liked_foods,
        disliked_foods: prefs.disliked_foods,
        guilty_pleasures: prefs.guilty_pleasures,
        guilty_pleasure_note: prefs.guilty_pleasure_note,
        preferred_stores: prefs.preferred_stores,
        max_stores_preference: prefs.max_stores_preference,
        onboarding_completed: prefs.onboarding_completed,
      },
      { onConflict: 'user_id' },
    )
    .select('*')
    .single();

  if (error) throw error;
  return normalizePreferences(data as Record<string, unknown>);
}

// -----------------------------------------------------------------------------
// 2. Kochbuch / Rezepte inkl. privatem Bild-Upload (Supabase Storage)
// -----------------------------------------------------------------------------

async function uploadRecipeImage(userId: string, file: File): Promise<string> {
  const client = requireClient();
  const compressed = await compressImageToJpeg(file);
  const randomId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const storagePath = `${userId}/${Date.now()}-${randomId}.jpg`;

  const { error } = await client.storage
    .from(RECIPE_IMAGE_BUCKET)
    .upload(storagePath, compressed, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) throw error;
  return storagePath;
}

async function resolveRecipeSignedUrl(imagePath: string | null): Promise<string | undefined> {
  if (!imagePath) return undefined;
  const client = requireClient();
  const { data } = await client.storage
    .from(RECIPE_IMAGE_BUCKET)
    .createSignedUrl(imagePath, SIGNED_URL_TTL_SECONDS);
  return data?.signedUrl;
}

export async function fetchRecipes(userId: string): Promise<Recipe[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('recipes')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(300);

  if (error) throw error;
  const rows = (data ?? []).map((row) => normalizeRecipeRow(row as Record<string, unknown>));

  const imagePaths = rows.map((r) => r.image_path).filter((p): p is string => Boolean(p));
  if (imagePaths.length === 0) return rows;

  const { data: signedList, error: signedError } = await client.storage
    .from(RECIPE_IMAGE_BUCKET)
    .createSignedUrls(imagePaths, SIGNED_URL_TTL_SECONDS);

  if (signedError || !signedList) return rows;

  const urlMap = new Map<string, string>();
  for (const entry of signedList) {
    if (entry.path && entry.signedUrl) {
      urlMap.set(entry.path, entry.signedUrl);
    }
  }

  return rows.map((row) => ({
    ...row,
    signedImageUrl: row.image_path ? urlMap.get(row.image_path) : undefined,
  }));
}

export async function createRecipe(
  userId: string,
  recipe: NewRecipe,
  imageFile?: File | null,
): Promise<Recipe> {
  const client = requireClient();
  let uploadedPath: string | null = recipe.image_path;

  if (imageFile) {
    uploadedPath = await uploadRecipeImage(userId, imageFile);
  }

  const { data, error } = await client
    .from('recipes')
    .insert({
      ...recipe,
      user_id: userId,
      image_path: uploadedPath,
    })
    .select('*')
    .single();

  if (error) {
    if (imageFile && uploadedPath) {
      await client.storage.from(RECIPE_IMAGE_BUCKET).remove([uploadedPath]);
    }
    throw error;
  }

  const normalized = normalizeRecipeRow(data as Record<string, unknown>);
  return {
    ...normalized,
    signedImageUrl: await resolveRecipeSignedUrl(normalized.image_path),
  };
}

export async function updateRecipe(
  userId: string,
  existing: Recipe,
  patch: Partial<NewRecipe>,
  imageFile?: File | null,
  removeImage = false,
): Promise<Recipe> {
  const client = requireClient();
  let nextImagePath = patch.image_path !== undefined ? patch.image_path : existing.image_path;
  let newlyUploadedPath: string | null = null;

  if (imageFile) {
    newlyUploadedPath = await uploadRecipeImage(userId, imageFile);
    nextImagePath = newlyUploadedPath;
  } else if (removeImage) {
    nextImagePath = null;
  }

  const { data, error } = await client
    .from('recipes')
    .update({
      ...patch,
      image_path: nextImagePath,
    })
    .eq('id', existing.id)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) {
    if (newlyUploadedPath) {
      await client.storage.from(RECIPE_IMAGE_BUCKET).remove([newlyUploadedPath]);
    }
    throw error;
  }

  // Altes Bild im Storage aufräumen, falls ersetzt oder entfernt
  if (existing.image_path && existing.image_path !== nextImagePath) {
    await client.storage.from(RECIPE_IMAGE_BUCKET).remove([existing.image_path]);
  }

  const normalized = normalizeRecipeRow(data as Record<string, unknown>);
  return {
    ...normalized,
    signedImageUrl:
      normalized.image_path === existing.image_path && existing.signedImageUrl
        ? existing.signedImageUrl
        : await resolveRecipeSignedUrl(normalized.image_path),
  };
}

export async function deleteRecipe(userId: string, recipe: Recipe): Promise<void> {
  const client = requireClient();
  if (recipe.image_path) {
    await client.storage.from(RECIPE_IMAGE_BUCKET).remove([recipe.image_path]);
  }
  const { error } = await client
    .from('recipes')
    .delete()
    .eq('id', recipe.id)
    .eq('user_id', userId);

  if (error) throw error;
}

// -----------------------------------------------------------------------------
// 3. Trend-Feedback (Social-Media-Food-Trends)
// -----------------------------------------------------------------------------

export async function fetchTrendFeedback(userId: string): Promise<TrendFeedback[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('trend_feedback')
    .select('*')
    .eq('user_id', userId);

  if (error) throw error;
  return (data ?? []).map((row) => ({
    user_id: String(row.user_id),
    trend_id: String(row.trend_id),
    status: row.status as TrendFeedbackStatus,
    notes: row.notes != null ? String(row.notes) : null,
    updated_at: row.updated_at != null ? String(row.updated_at) : undefined,
  }));
}

export async function upsertTrendFeedback(
  userId: string,
  trendId: string,
  status: TrendFeedbackStatus,
  notes: string | null = null,
): Promise<TrendFeedback> {
  const client = requireClient();
  const { data, error } = await client
    .from('trend_feedback')
    .upsert(
      {
        user_id: userId,
        trend_id: trendId,
        status,
        notes,
      },
      { onConflict: 'user_id,trend_id' },
    )
    .select('*')
    .single();

  if (error) throw error;
  return {
    user_id: String(data.user_id),
    trend_id: String(data.trend_id),
    status: data.status as TrendFeedbackStatus,
    notes: data.notes != null ? String(data.notes) : null,
    updated_at: data.updated_at != null ? String(data.updated_at) : undefined,
  };
}

// -----------------------------------------------------------------------------
// 4. Wochen-Mahlzeitenplaner
// -----------------------------------------------------------------------------

export async function fetchMealPlanEntries(userId: string): Promise<MealPlanEntry[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('meal_plan_entries')
    .select('*')
    .eq('user_id', userId)
    .order('plan_date', { ascending: true })
    .order('created_at', { ascending: true })
    .limit(600);

  if (error) throw error;
  return (data ?? []).map((row) => normalizeMealPlanRow(row as Record<string, unknown>));
}

export async function createMealPlanEntry(
  userId: string,
  entry: NewMealPlanEntry,
): Promise<MealPlanEntry> {
  const client = requireClient();
  const { data, error } = await client
    .from('meal_plan_entries')
    .insert({ ...entry, user_id: userId })
    .select('*')
    .single();

  if (error) throw error;
  return normalizeMealPlanRow(data as Record<string, unknown>);
}

export async function updateMealPlanEntry(
  userId: string,
  entryId: string,
  patch: Partial<NewMealPlanEntry>,
): Promise<MealPlanEntry> {
  const client = requireClient();
  const { data, error } = await client
    .from('meal_plan_entries')
    .update(patch)
    .eq('id', entryId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return normalizeMealPlanRow(data as Record<string, unknown>);
}

export async function deleteMealPlanEntry(userId: string, entryId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('meal_plan_entries')
    .delete()
    .eq('id', entryId)
    .eq('user_id', userId);

  if (error) throw error;
}

// -----------------------------------------------------------------------------
// 5. Einkaufsliste ("Was & Wo")
// -----------------------------------------------------------------------------

export async function fetchShoppingListItems(userId: string): Promise<ShoppingListItem[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('shopping_list_items')
    .select('*')
    .eq('user_id', userId)
    .order('is_checked', { ascending: true })
    .order('store', { ascending: true })
    .order('name', { ascending: true })
    .limit(500);

  if (error) throw error;
  return (data ?? []).map((row) => normalizeShoppingRow(row as Record<string, unknown>));
}

export async function createShoppingListItems(
  userId: string,
  items: NewShoppingListItem[],
): Promise<ShoppingListItem[]> {
  if (items.length === 0) return [];
  const client = requireClient();
  const payload = items.map((item) => ({ ...item, user_id: userId }));
  const { data, error } = await client
    .from('shopping_list_items')
    .insert(payload)
    .select('*');

  if (error) throw error;
  return (data ?? []).map((row) => normalizeShoppingRow(row as Record<string, unknown>));
}

export async function updateShoppingListItem(
  userId: string,
  itemId: string,
  patch: Partial<NewShoppingListItem>,
): Promise<ShoppingListItem> {
  const client = requireClient();
  const { data, error } = await client
    .from('shopping_list_items')
    .update(patch)
    .eq('id', itemId)
    .eq('user_id', userId)
    .select('*')
    .single();

  if (error) throw error;
  return normalizeShoppingRow(data as Record<string, unknown>);
}

export async function deleteShoppingListItem(userId: string, itemId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('shopping_list_items')
    .delete()
    .eq('id', itemId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function clearCheckedShoppingItems(userId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('shopping_list_items')
    .delete()
    .eq('user_id', userId)
    .eq('is_checked', true);

  if (error) throw error;
}

// -----------------------------------------------------------------------------
// 6. Prospekt-Wochenangebote (für Supermarkt-Spar-Optimierer)
// -----------------------------------------------------------------------------

export async function fetchStoreWeeklyDeals(userId: string): Promise<StoreWeeklyDeal[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('store_weekly_deals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []).map((row) => normalizeDealRow(row as Record<string, unknown>));
}

export async function createStoreWeeklyDeal(
  userId: string,
  deal: NewStoreWeeklyDeal,
): Promise<StoreWeeklyDeal> {
  const client = requireClient();
  const { data, error } = await client
    .from('store_weekly_deals')
    .insert({ ...deal, user_id: userId })
    .select('*')
    .single();

  if (error) throw error;
  return normalizeDealRow(data as Record<string, unknown>);
}

export async function deleteStoreWeeklyDeal(userId: string, dealId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('store_weekly_deals')
    .delete()
    .eq('id', dealId)
    .eq('user_id', userId);

  if (error) throw error;
}

export async function createStoreWeeklyDealsBatch(
  userId: string,
  deals: NewStoreWeeklyDeal[],
): Promise<StoreWeeklyDeal[]> {
  if (deals.length === 0) return [];
  const client = requireClient();
  const payload = deals.map((d) => ({ ...d, user_id: userId }));
  const { data, error } = await client
    .from('store_weekly_deals')
    .insert(payload)
    .select('*');

  if (error) throw error;
  return (data ?? []).map((row) => normalizeDealRow(row as Record<string, unknown>));
}

export async function clearAllStoreWeeklyDeals(userId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client
    .from('store_weekly_deals')
    .delete()
    .eq('user_id', userId);

  if (error) throw error;
}

/**
 * Ruft aktuelle deutsche Wochenangebote über den lokalen Vite-Proxy (/api/supermarket-deals)
 * oder (bei Online-Hosting) über die Supabase Edge Function `fetch-supermarket-deals` ab.
 */
export async function fetchLiveSupermarketDeals(
  request: LiveDealsRequest,
): Promise<{ deals: NewStoreWeeklyDeal[]; rawCount: number; source: 'dev_proxy' | 'edge_function' }> {
  // 1. Lokaler Dev-Proxy (vite.config.ts)
  try {
    const res = await fetch('/api/supermarket-deals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(request),
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const json = (await res.json()) as {
        deals?: NewStoreWeeklyDeal[];
        rawCount?: number;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || `Abruf fehlgeschlagen (HTTP ${res.status})`);
      }
      return {
        deals: json.deals ?? [],
        rawCount: json.rawCount ?? 0,
        source: 'dev_proxy',
      };
    }
  } catch (err) {
    // Wenn der lokale Proxy einen fachlichen Fehler (z. B. fehlender Token / 401) meldet, direkt weiterreichen
    if (err instanceof Error && !err.message.includes('Failed to fetch')) {
      throw err;
    }
  }

  // 2. Fallback für Online-Hosting (Vercel/Netlify): Supabase Edge Function
  const client = requireClient();
  const { data, error } = await client.functions.invoke('fetch-supermarket-deals', {
    body: {
      provider: request.provider,
      apifyToken: request.apifyToken,
      actorInput: buildApifyActorPayload(request),
    },
  });

  if (error) {
    throw new Error(
      `Angebots-Abruf über Supabase Edge Function fehlgeschlagen: ${error.message}`,
    );
  }

  const rawItems = (data as { rawItems?: unknown[] } | null)?.rawItems ?? [];
  return {
    deals: parseExternalDealsPayload(rawItems, request.preferredStores),
    rawCount: rawItems.length,
    source: 'edge_function',
  };
}

// -----------------------------------------------------------------------------
// 7. Phase 3.5: "Wirklich gegessen" – Tatsächliches Ernährungstagebuch & Foto-KI
// -----------------------------------------------------------------------------

function normalizeFoodLogRow(row: Record<string, unknown>): FoodLogEntry {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    log_date: String(row.log_date),
    meal_slot: (row.meal_slot as FoodLogEntry['meal_slot']) ?? 'snack',
    title: String(row.title),
    servings: Number(row.servings ?? 1),
    calories_kcal: Number(row.calories_kcal ?? 0),
    protein_g: Number(row.protein_g ?? 0),
    carbs_g: Number(row.carbs_g ?? 0),
    fat_g: Number(row.fat_g ?? 0),
    source: (row.source as FoodLogEntry['source']) ?? 'manual',
    occasion: (row.occasion as FoodLogEntry['occasion']) ?? 'regular',
    meal_plan_entry_id: row.meal_plan_entry_id != null ? String(row.meal_plan_entry_id) : null,
    recipe_id: row.recipe_id != null ? String(row.recipe_id) : null,
    image_path: row.image_path != null ? String(row.image_path) : null,
    notes: row.notes != null ? String(row.notes) : null,
    logged_at: row.logged_at != null ? String(row.logged_at) : new Date().toISOString(),
    created_at: row.created_at != null ? String(row.created_at) : undefined,
    updated_at: row.updated_at != null ? String(row.updated_at) : undefined,
  };
}

async function uploadFoodLogImage(userId: string, file: File): Promise<string> {
  const client = requireClient();
  const compressed = await compressImageToJpeg(file, 1200, 0.82);
  const randomId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const storagePath = `${userId}/food-logs/${Date.now()}-${randomId}.jpg`;

  const { error } = await client.storage
    .from(RECIPE_IMAGE_BUCKET)
    .upload(storagePath, compressed, {
      contentType: 'image/jpeg',
      upsert: false,
    });

  if (error) throw error;
  return storagePath;
}

export async function fetchFoodLogEntries(userId: string): Promise<FoodLogEntry[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('food_log_entries')
    .select('*')
    .eq('user_id', userId)
    .order('log_date', { ascending: false })
    .order('logged_at', { ascending: false })
    .limit(500);

  if (error) throw error;
  const rows = (data ?? []).map((row) => normalizeFoodLogRow(row as Record<string, unknown>));

  const imagePaths = rows.map((r) => r.image_path).filter((p): p is string => Boolean(p));
  if (imagePaths.length === 0) return rows;

  const { data: signedList, error: signedError } = await client.storage
    .from(RECIPE_IMAGE_BUCKET)
    .createSignedUrls(imagePaths, SIGNED_URL_TTL_SECONDS);

  if (signedError || !signedList) return rows;

  const urlMap = new Map<string, string>();
  for (const entry of signedList) {
    if (entry.path && entry.signedUrl) {
      urlMap.set(entry.path, entry.signedUrl);
    }
  }

  return rows.map((row) => ({
    ...row,
    signedImageUrl: row.image_path ? urlMap.get(row.image_path) : undefined,
  }));
}

export async function createFoodLogEntry(
  userId: string,
  entry: NewFoodLogEntry,
  imageFile?: File | null,
): Promise<FoodLogEntry> {
  const client = requireClient();
  let uploadedPath: string | null = entry.image_path;

  if (imageFile) {
    uploadedPath = await uploadFoodLogImage(userId, imageFile);
  }

  const { data, error } = await client
    .from('food_log_entries')
    .insert({
      ...entry,
      user_id: userId,
      image_path: uploadedPath,
      logged_at: entry.logged_at ?? new Date().toISOString(),
    })
    .select('*')
    .single();

  if (error) {
    if (imageFile && uploadedPath) {
      await client.storage.from(RECIPE_IMAGE_BUCKET).remove([uploadedPath]);
    }
    throw error;
  }

  const normalized = normalizeFoodLogRow(data as Record<string, unknown>);
  return {
    ...normalized,
    signedImageUrl: await resolveRecipeSignedUrl(normalized.image_path),
  };
}

export async function deleteFoodLogEntry(userId: string, entry: FoodLogEntry): Promise<void> {
  const client = requireClient();
  if (entry.image_path) {
    await client.storage.from(RECIPE_IMAGE_BUCKET).remove([entry.image_path]);
  }
  const { error } = await client
    .from('food_log_entries')
    .delete()
    .eq('id', entry.id)
    .eq('user_id', userId);

  if (error) throw error;
}

/**
 * Schätzt Kalorien & Makros eines Essensfotos über den lokalen Vite-Proxy (/api/analyze-meal-photo)
 * oder (bei Online-Hosting) über die Supabase Edge Function `analyze-meal-photo`.
 */
export async function analyzeMealPhoto(
  file: File,
  hint = '',
): Promise<{ analysis: MealPhotoAnalysisResult; source: 'dev_proxy' | 'edge_function' }> {
  const compressed = await compressImageToJpeg(file, 1024, 0.8);
  const imageBase64 = await blobToBase64(compressed);
  const mimeType = compressed.type || 'image/jpeg';

  // 1. Lokaler Dev-Proxy (vite.config.ts)
  try {
    const res = await fetch('/api/analyze-meal-photo', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType, hint }),
    });

    const contentType = res.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const json = (await res.json()) as {
        analysis?: MealPhotoAnalysisResult;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(json.error || `Foto-Analyse fehlgeschlagen (HTTP ${res.status})`);
      }
      if (json.analysis) {
        return { analysis: json.analysis, source: 'dev_proxy' };
      }
    }
  } catch (err) {
    if (err instanceof Error && !err.message.includes('Failed to fetch')) {
      throw err;
    }
  }

  // 2. Fallback für Online-Hosting: Supabase Edge Function
  const client = requireClient();
  const { data, error } = await client.functions.invoke('analyze-meal-photo', {
    body: { imageBase64, mimeType, hint },
  });

  if (error) {
    throw new Error(`Foto-Analyse über Supabase Edge Function fehlgeschlagen: ${error.message}`);
  }

  const rawText = String((data as { rawText?: string } | null)?.rawText ?? '');
  return {
    analysis: parseGeminiMealPhotoJson(rawText),
    source: 'edge_function',
  };
}
