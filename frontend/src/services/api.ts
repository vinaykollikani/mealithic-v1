// frontend/src/services/api.ts

import axios from "axios";
import { supabase } from "@/lib/supabase"; // ✅ SINGLETON

const API_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

const api = axios.create({
  baseURL: `${API_URL}/api`,
  headers: {
    "Content-Type": "application/json",
  },
  timeout: 20000,
});

// ----------------------------
// ATTACH AUTH TOKEN (FIXED)
// ----------------------------
api.interceptors.response.use(
  (res) => res,
  async (error) => {
    if (error.response?.status === 401) {
      console.warn("Unauthorized request");

      // Optional: logout or reset cache
      // supabase.auth.signOut();

      return Promise.reject(error);
    }

    return Promise.reject(error);
  }
);
api.interceptors.request.use(async (config) => {
  try {
    // Get current session safely
    const { data, error } = await supabase.auth.getSession();

    if (error) {
      console.warn("Session error:", error);
      return config;
    }

    const token = data.session?.access_token;

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

  } catch (err) {
    console.warn("Auth attach failed:", err);
  }

  return config;
});

// ----------------------------
// RESPONSE HANDLER
// ----------------------------
function handle(res: any) {
  return res.data?.data || res.data;
}

// ----------------------------
// MEALS
// ----------------------------
export const getMealPlan = async () => {
  const res = await api.get("/meals/plan");
  return handle(res);
};

export const getWeeklyPlan = async () => {
  const res = await api.get("/meals/weekly");
  return handle(res);
};

export const getLoggedMeals = async () => {
  const res = await api.get("/meals/logged");
  return handle(res);
};

export const logMeal = async (meal_id: number) => {
  const res = await api.post("/meals/log", { meal_id });
  return handle(res);
};

// ----------------------------
// SWAPS
// ----------------------------
export const getSwapOptions = async (meal_id: number, meal_type: string) => {
  const res = await api.post("/swap/meal", { meal_id, meal_type });
  return handle(res);
};

export const confirmSwap = async (item_id: number, new_meal_id: number) => {
  const res = await api.post("/swap/confirm", { item_id, new_meal_id });
  return handle(res);
};

// ----------------------------
// USER (WITH CACHE)
// ----------------------------
let profileCache: any = null;

export const getUserProfile = async () => {
  if (profileCache) return profileCache;

  const res = await api.get("/user/profile");
  const data = handle(res);

  profileCache = data;
  return data;
};

// ----------------------------
// ONBOARDING & PROFILE UPDATES
// ----------------------------
export const saveProfile = async (data: any) => {
  const res = await api.post("/onboarding/profile", data);
  profileCache = null; // Clear cache to reflect updates
  return handle(res);
};

export const savePreferences = async (data: any) => {
  const res = await api.post("/onboarding/preferences", data);
  profileCache = null;
  return handle(res);
};

export const saveConditions = async (data: any) => {
  const res = await api.post("/onboarding/conditions", data);
  profileCache = null;
  return handle(res);
};

export const completeOnboard = async () => {
  const res = await api.post("/onboarding/complete");
  profileCache = null;
  return handle(res);
};

export const generateMealPlanFromOnboarding = async () => {
  const res = await api.get("/meals/plan");
  return handle(res);
};

// ----------------------------
// NUTRITION
// ----------------------------
export const getNutritionExplanation = async () => {
  const res = await api.get("/nutrition/explanation");
  return handle(res);
};

// ----------------------------
// RECIPE
// ----------------------------
export const generateRecipe = async (meal_id: number) => {
  const res = await api.post("/recipes/generate", { meal_id });
  return handle(res);
};

// ----------------------------
// DEFAULT EXPORT
// ----------------------------
export default api;