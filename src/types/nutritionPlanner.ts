export type DietStyle =
  | 'balanced'
  | 'high_protein'
  | 'low_carb'
  | 'mediterranean'
  | 'vegetarian'
  | 'vegan'
  | 'flexitarian';

export type RecipeCategory = 'breakfast' | 'lunch' | 'dinner' | 'main' | 'dessert' | 'snack';

export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'dessert' | 'snack';

export type RecipeRating = 'favorite' | 'good' | 'skip';

export type TrendFeedbackStatus = 'saved' | 'liked' | 'disliked';

export interface NutritionPreferences {
  user_id: string;
  diet_style: DietStyle;
  liked_foods: string[];
  disliked_foods: string[];
  guilty_pleasures: string[];
  guilty_pleasure_note: string | null;
  preferred_stores: string[];
  max_stores_preference: number;
  onboarding_completed: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface RecipeIngredient {
  id: string;
  name: string;
  amount: number | null;
  unit: string;
  store: string;
}

export interface Recipe {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  category: RecipeCategory;
  servings: number;
  prep_minutes: number | null;
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  ingredients: RecipeIngredient[];
  instructions: string | null;
  image_path: string | null;
  signedImageUrl?: string;
  rating: RecipeRating | null;
  taste_notes: string | null;
  rated_at: string | null;
  source_trend_id: string | null;
  is_guilty_pleasure: boolean;
  created_at?: string;
  updated_at?: string;
}

export type NewRecipe = Omit<
  Recipe,
  'id' | 'user_id' | 'signedImageUrl' | 'created_at' | 'updated_at'
>;

export interface TrendFeedback {
  user_id: string;
  trend_id: string;
  status: TrendFeedbackStatus;
  notes: string | null;
  updated_at?: string;
}

export interface FoodTrendIdea {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  platform: 'TikTok' | 'Instagram' | 'YouTube';
  trendReason: string;
  category: RecipeCategory;
  dietTags: DietStyle[];
  foodTags: string[];
  prepMinutes: number;
  servings: number;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  isGuiltyPleasureAlternative?: boolean;
  guiltyPleasureMatches?: string[];
  ingredients: Omit<RecipeIngredient, 'id'>[];
  instructions: string;
  sourceUrl?: string;
  publishedAt?: string;
  isWeeklyFresh?: boolean;
}

export interface LiveFoodTrendsFeed {
  updatedAt: string;
  nextUpdateAt: string;
  scheduleLabel: string;
  weekLabel: string;
  source: 'youtube-gemini' | 'youtube-feed' | 'curated-rotation';
  trends: FoodTrendIdea[];
}

export interface MealPlanEntry {
  id: string;
  user_id: string;
  plan_date: string; // YYYY-MM-DD
  meal_slot: MealSlot;
  recipe_id: string | null;
  title: string;
  servings: number;
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  is_consumed: boolean;
  is_guilty_pleasure: boolean;
  notes: string | null;
  created_at?: string;
  updated_at?: string;
}

export type NewMealPlanEntry = Omit<
  MealPlanEntry,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;

export interface ShoppingListItem {
  id: string;
  user_id: string;
  name: string;
  amount: number | null;
  unit: string;
  store: string;
  estimated_price_eur: number | null;
  is_checked: boolean;
  source_week_start: string | null;
  recipe_titles: string[];
  created_at?: string;
  updated_at?: string;
}

export type NewShoppingListItem = Omit<
  ShoppingListItem,
  'id' | 'user_id' | 'created_at' | 'updated_at'
>;

export interface StoreWeeklyDeal {
  id: string;
  user_id: string;
  store: string;
  item_name: string;
  price_eur: number;
  regular_price_eur: number | null;
  unit_label: string;
  valid_until: string | null;
  created_at?: string;
}

export type NewStoreWeeklyDeal = Omit<StoreWeeklyDeal, 'id' | 'user_id' | 'created_at'>;

export interface DayMealNutritionTotals {
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  mealCount: number;
  consumedCount: number;
  guiltyPleasureCount: number;
}

export interface StorePriceAssignment {
  itemId: string;
  itemName: string;
  chosenStore: string;
  priceEur: number;
  isDealPrice: boolean;
  dealLabel?: string;
}

export interface StoreSplitOption {
  storeCount: number;
  stores: string[];
  totalPriceEur: number;
  savingsVsBestSingleEur: number;
  dealHitsCount: number;
  assignments: StorePriceAssignment[];
}

// -----------------------------------------------------------------------------
// Phase 3.5: "Wirklich gegessen" – Tatsächliches Ernährungstagebuch & Foto-KI
// -----------------------------------------------------------------------------

export type FoodLogSource = 'planned' | 'manual' | 'voice' | 'photo';

export type FoodLogOccasion = 'regular' | 'spontaneous' | 'invitation' | 'craving';

export interface FoodLogEntry {
  id: string;
  user_id: string;
  log_date: string; // YYYY-MM-DD
  meal_slot: MealSlot;
  title: string;
  servings: number;
  calories_kcal: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  source: FoodLogSource;
  occasion: FoodLogOccasion;
  meal_plan_entry_id: string | null;
  recipe_id: string | null;
  image_path: string | null;
  signedImageUrl?: string;
  notes: string | null;
  logged_at: string;
  created_at?: string;
  updated_at?: string;
}

export type NewFoodLogEntry = Omit<
  FoodLogEntry,
  'id' | 'user_id' | 'signedImageUrl' | 'logged_at' | 'created_at' | 'updated_at'
> & {
  logged_at?: string;
};

export interface DayFoodLogSummary {
  eatenCaloriesKcal: number;
  eatenProteinG: number;
  eatenCarbsG: number;
  eatenFatG: number;
  targetCaloriesKcal: number;
  targetProteinG: number;
  targetCarbsG: number;
  targetFatG: number;
  remainingCaloriesKcal: number;
  remainingProteinG: number;
  entryCount: number;
  plannedEntryCount: number;
  spontaneousEntryCount: number;
}

export interface MealPhotoAnalysisResult {
  title: string;
  estimatedPortion: string;
  caloriesKcal: number;
  proteinG: number;
  carbsG: number;
  fatG: number;
  mealSlot: MealSlot;
  confidence: 'high' | 'medium' | 'low';
  notes: string;
}
