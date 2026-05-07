// frontend/src/services/api.ts — PATCHED
// Adds getDebugMealContext export that useDebugMealContext.ts imports.
// All other functions unchanged from previous fix session.

import { supabase } from '../lib/supabase';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5001/api';

type ApiMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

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
    const isNetwork = fetchError instanceof TypeError;
    if (isNetwork) throw new Error(`Network error: Cannot reach ${API_BASE}. Is the backend running?`);
    throw fetchError;
  }

  return handle<T>(res);
}

async function handle<T>(res: Response): Promise<T> {
  let json: any = {};
  try {
    const text = await res.text();
    if (text) json = JSON.parse(text);
  } catch {
    throw new Error(`Invalid JSON response from server (HTTP ${res.status})`);
  }

  if (!res.ok) {
    const msg = json.error || json.message || `HTTP ${res.status}`;
    throw new Error(msg);
  }

  if (json.success === true) return json.data as T;
  if (json.success === false) throw new Error(json.error || 'API error');
  if (json.data !== undefined) return json.data as T;
  return json as T;
}

// ─── User profile ──────────────────────────────────────────────────────────────
export async function getUserProfile() { return request('/user/profile'); }
export async function updateUserProfile(data: Record<string, unknown>) {
  return request('/user/profile', { method: 'PUT', body: data });
}

// ─── Meal plan ─────────────────────────────────────────────────────────────────
export async function generateMealPlan() {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}/meals/generate`, { method: 'POST', headers });
  return handle<any>(res);
}
export async function generateMealPlanFromOnboarding() { return generateMealPlan(); }
export async function getMealPlan() { return request<any>('/meals/plan'); }

export async function getWeeklyMeals() { return request<any>('/meals/weekly'); }
export async function getWeeklyPlan() { return getWeeklyMeals(); }

export async function logMeal(mealId: number | string) {
  return request('/meals/log', { method: 'POST', body: { meal_id: mealId } });
}
export async function getLoggedMeals() {
  return request<{ logs: unknown[]; totals: Record<string, number> }>('/meals/logged');
}

// ─── Debug meal context ────────────────────────────────────────────────────────
// FIX: This export was missing — useDebugMealContext.ts imports it, crashing dashboard.
export interface DebugMealContextResponse {
  user_id: string;
  profile?: Record<string, unknown>;
  preferences?: Record<string, unknown>;
  conditions?: Array<{ name: string; [key: string]: unknown }>;
  constraints?: Record<string, unknown>;
  latest_plan?: {
    plan_id: string | number;
    meals_generated: number;
    calorie_target: number;
    created_at?: string;
  } | null;
  [key: string]: unknown;
}

export async function getDebugMealContext(): Promise<DebugMealContextResponse> {
  try {
    return await request<DebugMealContextResponse>('/meals/debug-context');
  } catch (err) {
    // Endpoint may not exist in all environments — return safe empty context
    console.warn('[api] getDebugMealContext failed (endpoint may not exist):', (err as Error).message);
    return { user_id: '' };
  }
}

// ─── Onboarding ────────────────────────────────────────────────────────────────
export async function submitOnboardingProfile(data: Record<string, unknown>) {
  return request('/onboarding/profile', { method: 'POST', body: data });
}
export async function submitOnboardingPreferences(data: Record<string, unknown>) {
  return request('/onboarding/preferences', { method: 'POST', body: data });
}
export async function submitOnboardingConditions(data: Record<string, unknown>) {
  return request('/onboarding/conditions', { method: 'POST', body: data });
}
export async function completeOnboarding() {
  return request('/onboarding/complete', { method: 'POST' });
}

// ─── Swap ──────────────────────────────────────────────────────────────────────
export async function getSwapOptions(mealId: number | string, mealType: string) {
  const result = await request<unknown>('/swap/meal', {
    method: 'POST',
    body: { meal_id: mealId, meal_type: mealType },
  });
  if (Array.isArray(result)) return result as any[];
  return [];
}
export async function swapMeal(mealId: number | string, mealType: string) {
  return getSwapOptions(mealId, mealType);
}
export async function confirmSwap(itemId: number | string, newMealId: number | string) {
  return request('/swap/confirm', { method: 'POST', body: { item_id: itemId, new_meal_id: newMealId } });
}

// ─── Recipes ───────────────────────────────────────────────────────────────────
export async function getRecipe(mealId: number | string) {
  return request<any>(`/recipes/${mealId}`);
}
export async function generateRecipe(mealId: number | string) {
  return request<Record<string, unknown>>('/recipes/generate', { method: 'POST', body: { meal_id: mealId } });
}

// ─── Nutrition ─────────────────────────────────────────────────────────────────
export async function getNutritionExplanation() { return request('/nutrition/explanation'); }

// ─── Chatbot ───────────────────────────────────────────────────────────────────
export async function askChatbot(question: string) {
  return request<{ answer: string }>('/chatbot/ask', { method: 'POST', body: { question } });
}

// ─── Admin ─────────────────────────────────────────────────────────────────────
export async function getAdminStats() { return request('/admin/stats'); }

// ─── Temporary ─────────────────────────────────────────────────────────────────
export async function activateTemporaryCondition(data: Record<string, unknown>) {
  return request('/temporary/activate', { method: 'POST', body: data });
}
export async function getTemporaryConditions() { return request('/temporary/list'); }

// ─── Legacy Compatibility ──────────────────────────────────────────────────────
const api = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown) => request<T>(path, { method: 'POST', body }),
  put: <T>(path: string, body?: unknown) => request<T>(path, { method: 'PUT', body }),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
};

export default api;