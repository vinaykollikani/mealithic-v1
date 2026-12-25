import { supabase } from '../lib/supabase';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export interface ApiError extends Error {
  status?: number;
  code?: string;
  reasons?: string[];
}

export interface UserProfileRecord {
  id: string;
  full_name?: string | null;
  email?: string;
  age?: number | null;
  gender?: string | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  activity_level?: string | null;
  goal?: string | null;
  bmi?: number | null;
  bmr?: number | null;
  calorie_target?: number | null;
  diet_style?: string | null;
  cuisine?: string | null;
  meal_frequency?: number | null;
  onboarding_done?: boolean;
  is_admin?: boolean;
}

export interface SafetyScreenRecord {
  user_id?: string;
  has_kidney_disease: boolean;
  takes_potassium_affecting_meds: boolean;
  is_pregnant: boolean;
  is_under_18: boolean;
  takes_glucose_lowering_meds: boolean;
  has_food_allergies_or_celiac: boolean;
  notes?: string | null;
  screened_at?: string;
}

export interface SupportedCondition {
  condition_id: number;
  name: string;
  category: string;
  condition_type?: string;
  description?: string | null;
  is_supported?: boolean;
}

export interface UserCondition {
  id: number;
  name: string;
  category?: string;
  severity: 'mild' | 'moderate' | 'severe';
}

export interface UserProfileEnvelope {
  user: { id: string; email: string };
  profile: UserProfileRecord | null;
  preferences: {
    diet_preference?: string | null;
    cuisine_preferences?: string[] | null;
    allergies?: string[] | null;
  } | null;
  safety_screen: SafetyScreenRecord | null;
  conditions: UserCondition[];
  constraints: Record<string, unknown> | null;
}

export interface FoodRecord {
  food_id: number;
  name: string;
  category: string;
  diet_style: string;
  cuisine: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  saturated_fat_g?: number | null;
  fiber_g: number;
  sugar_g: number;
  added_sugar_g?: number | null;
  sodium_mg: number;
  potassium_mg?: number | null;
  cholesterol_mg?: number | null;
  data_source?: string;
  fdc_id?: string | null;
  source_license?: string | null;
}

export interface ConditionRuleRecord {
  id: string;
  condition_id: string;
  condition_pk?: number | null;
  condition_name: string;
  category: string;
  is_verified: boolean;
  macronutrient_targets?: Record<string, unknown> | null;
  micronutrient_constraints?: Record<string, unknown> | null;
  glycemic_controls?: Record<string, unknown> | null;
  boolean_flags?: Record<string, unknown> | null;
  source_name?: string | null;
  source_url?: string | null;
  source_quote?: string | null;
  guideline_notes?: string | null;
  conditions?: { name: string; category: string; is_supported: boolean } | null;
}

export interface MealTemplateRecord {
  template_id: number;
  meal_type: string;
  diet_style: string;
  cuisine: string;
  protein_source?: string | null;
  carb_source?: string | null;
  vegetable?: string | null;
  extra?: string | null;
  is_safe_fallback: boolean;
}

export interface AdminStatsResponse {
  total_users: number;
  total_meal_plans: number;
  total_foods: number;
  total_logs: number;
  chart_data: Array<{ date: string; meals: number }>;
}

export interface RecipeResponse {
  meal_id: number;
  title: string;
  description: string;
  prep_time: string;
  difficulty: string;
  ingredients: string[];
  steps: string[];
  tips: string[];
  why_this_works: string;
  generated_by_ai?: boolean;
  nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
    sodium?: number;
    sugar?: number;
    added_sugar?: number | null;
  };
}

export interface SwapOptionResponse {
  new_meal_id: number;
  name: string;
  items: string[];
  total_calories: number;
  total_protein: number;
  total_carbs: number;
  total_fat: number;
  total_sodium?: number;
  total_added_sugar?: number | null;
  cuisine?: string;
}

export interface WeeklyPlanData {
  plan_id?: number;
  calorie_target?: number;
  target_calories?: number;
  start_date?: string;
  end_date?: string;
  created_at?: string;
  meal_plan_items?: Array<{
    item_id: number;
    plan_id: number;
    meal_id: number;
    day_number: number;
    meal_type: string;
    meals?: {
      meal_id: number;
      name: string;
      meal_type: string;
      item_names?: string[];
      total_calories: number;
      total_protein: number;
      total_carbs: number;
      total_fat: number;
      total_fiber?: number;
      total_sugar?: number;
      total_added_sugar?: number | null;
      total_sodium?: number;
      cuisine?: string;
      diet_style?: string;
      insight?: string;
    };
  }>;
  weekly_stats?: Array<{ day: string; calories: number; protein: number; carbs: number; fat: number }>;
  constraints_used?: Record<string, unknown>;
}

export interface TemporaryConditionItem {
  condition_id: number;
  name: string;
  description?: string | null;
  temporary_conditions?: Array<{ duration_days: number }> | { duration_days: number } | null;
}

export interface ActiveTemporaryCondition {
  id: number;
  condition_id: number;
  expires_at: string;
  is_active: boolean;
  conditions?: { name: string; category: string; description?: string | null } | null;
}

export interface TemporaryPreviewResponse {
  requires_confirmation?: boolean;
  preview?: {
    condition_id: number;
    name?: string;
    duration_days: number;
    rules_applied: Record<string, unknown>;
    preferred_foods: string;
    avoid_foods: string;
    message: string;
  };
  message?: string;
  expires_at?: string;
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

async function request<T>(
  path: string,
  options: { method?: ApiMethod; body?: unknown } = {}
): Promise<T> {
  const headers = await getAuthHeaders();
  const url = `${API_BASE}${path}`;

  let res: Response;
  try {
    res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body == null ? undefined : JSON.stringify(options.body),
    });
  } catch (fetchError) {
    if (fetchError instanceof TypeError) {
      throw new Error(`Network error: Cannot reach ${API_BASE}. Is the backend running?`);
    }
    throw fetchError;
  }

  return handle<T>(res);
}

async function handle<T>(res: Response): Promise<T> {
  let json: Record<string, unknown> = {};
  try {
    const text = await res.text();
    if (text) json = JSON.parse(text) as Record<string, unknown>;
  } catch {
    throw new Error(`Invalid JSON response from server (HTTP ${res.status})`);
  }

  if (!res.ok) {
    const msg = String(json.error || json.message || `HTTP ${res.status}`);
    const err: ApiError = new Error(msg);
    err.status = res.status;
    if (typeof json.code === 'string') err.code = json.code;
    if (Array.isArray(json.reasons)) err.reasons = json.reasons.map(String);
    throw err;
  }

  if (json.success === true) return json.data as T;
  if (json.success === false) throw new Error(String(json.error || 'API error'));
  if (json.data !== undefined) return json.data as T;
  return json as T;
}

// ─── User profile ──────────────────────────────────────────────────────────────
export async function getUserProfile() {
  return request<UserProfileEnvelope>('/user/profile');
}

// ─── Meal plan ─────────────────────────────────────────────────────────────────
export async function generateMealPlan() {
  return request<Record<string, unknown>>('/meals/generate', { method: 'POST' });
}
export async function generateMealPlanFromOnboarding() {
  return generateMealPlan();
}
export async function getMealPlan() {
  return request<Record<string, unknown>>('/meals/plan');
}
export async function getWeeklyMeals() {
  return request<WeeklyPlanData>('/meals/weekly');
}
export async function getWeeklyPlan() {
  return getWeeklyMeals();
}
export async function logMeal(mealId: number | string) {
  return request<{ message: string; log: Record<string, unknown> }>('/meals/log', {
    method: 'POST',
    body: { meal_id: mealId },
  });
}
export async function getLoggedMeals() {
  return request<{ logs: Array<Record<string, unknown>>; totals: Record<string, number> }>('/meals/logged');
}

// ─── Onboarding & Safety Screen ────────────────────────────────────────────────
export async function submitOnboardingProfile(data: Record<string, unknown>) {
  return request<{ message: string; profile: UserProfileRecord; constraints: Record<string, unknown> | null }>(
    '/onboarding/profile',
    { method: 'POST', body: data }
  );
}
export async function submitOnboardingPreferences(data: Record<string, unknown>) {
  return request<{ message: string }>('/onboarding/preferences', { method: 'POST', body: data });
}
export async function submitOnboardingConditions(data: { conditions: Array<{ name: string; severity: string }> }) {
  return request<{ message: string }>('/onboarding/conditions', { method: 'POST', body: data });
}
export async function saveSafetyScreen(data: SafetyScreenRecord) {
  return request<{ safety_screen: SafetyScreenRecord; cleared: boolean; flagged_reasons: string[] }>(
    '/onboarding/safety-screen',
    { method: 'POST', body: data }
  );
}
export async function getSafetyScreen() {
  return request<SafetyScreenRecord | null>('/onboarding/safety-screen');
}
export async function getSupportedConditions() {
  return request<SupportedCondition[]>('/onboarding/conditions/list');
}
export async function completeOnboarding() {
  return request<{ message: string }>('/onboarding/complete', { method: 'POST' });
}

// ─── Swap ──────────────────────────────────────────────────────────────────────
export async function getSwapOptions(mealId: number | string, mealType: string) {
  const result = await request<SwapOptionResponse[]>('/swap/meal', {
    method: 'POST',
    body: { meal_id: mealId, meal_type: mealType },
  });
  return Array.isArray(result) ? result : [];
}
export async function swapMeal(mealId: number | string, mealType: string) {
  return getSwapOptions(mealId, mealType);
}
export async function confirmSwap(itemId: number | string, newMealId: number | string) {
  return request<{ message: string }>('/swap/confirm', {
    method: 'POST',
    body: { item_id: itemId, new_meal_id: newMealId },
  });
}

// ─── Recipes ───────────────────────────────────────────────────────────────────
export async function getRecipe(mealId: number | string) {
  return request<RecipeResponse>(`/recipes/${mealId}`);
}
export async function generateRecipe(mealId: number | string) {
  return request<RecipeResponse>('/recipes/generate', {
    method: 'POST',
    body: { meal_id: mealId },
  });
}

// ─── Nutrition ─────────────────────────────────────────────────────────────────
export async function getNutritionExplanation() {
  return request<Record<string, unknown>>('/nutrition/explanation');
}

// ─── Chatbot ───────────────────────────────────────────────────────────────────
export async function askChatbot(
  question: string,
  history: Array<{ role: 'user' | 'assistant'; content: string }> = []
) {
  return request<{ answer: string; context: Record<string, unknown> }>('/chatbot/ask', {
    method: 'POST',
    body: { question, history },
  });
}

// ─── Temporary Conditions ──────────────────────────────────────────────────────
export async function getTemporaryConditions() {
  return request<TemporaryConditionItem[]>('/temporary/list');
}
export async function getActiveTemporaryConditions() {
  return request<ActiveTemporaryCondition[]>('/temporary/active');
}
export async function activateTemporaryCondition(data: {
  condition_id: number;
  duration_days?: number;
  confirmed?: boolean;
}) {
  return request<TemporaryPreviewResponse>('/temporary/activate', { method: 'POST', body: data });
}
export async function deactivateTemporaryCondition(id: number) {
  return request<{ message: string }>(`/temporary/deactivate/${id}`, { method: 'DELETE' });
}

// ─── Admin ─────────────────────────────────────────────────────────────────────
export async function adminGetFoods() {
  return request<FoodRecord[]>('/admin/foods');
}
export async function adminAddFood(data: Partial<FoodRecord>) {
  return request<FoodRecord>('/admin/foods', { method: 'POST', body: data });
}
export async function adminUpdateFood(id: number, data: Partial<FoodRecord>) {
  return request<FoodRecord>(`/admin/foods/${id}`, { method: 'PUT', body: data });
}
export async function adminDeleteFood(id: number) {
  return request<{ deleted_id: number }>(`/admin/foods/${id}`, { method: 'DELETE' });
}
export async function adminGetConditionRules() {
  return request<ConditionRuleRecord[]>('/admin/condition-rules');
}
export async function adminUpdateConditionRule(id: string, data: Partial<ConditionRuleRecord>) {
  return request<ConditionRuleRecord>(`/admin/condition-rule/${id}`, { method: 'PUT', body: data });
}
export async function adminGetMealTemplates() {
  return request<MealTemplateRecord[]>('/admin/meal-templates');
}
export async function adminAddMealTemplate(data: Partial<MealTemplateRecord>) {
  return request<MealTemplateRecord>('/admin/meal-templates', { method: 'POST', body: data });
}
export async function adminGetStats() {
  return request<AdminStatsResponse>('/admin/stats');
}

const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export default api;