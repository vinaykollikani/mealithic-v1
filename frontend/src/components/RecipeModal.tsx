'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { getRecipe } from '../services/api';

interface RecipeData {
  title: string;
  description: string;
  prep_time: string;
  difficulty: string;
  ingredients: string[];
  steps: string[];
  tips: string[];
  why_this_works: string;
  nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber?: number;
    added_sugar?: number | null;
    sodium?: number;
  };
}

interface RecipeModalProps {
  isOpen: boolean;
  onClose: () => void;
  mealId: number | string | null;
  mealName?: string;
}

export default function RecipeModal({ isOpen, onClose, mealId, mealName }: RecipeModalProps) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [recipe, setRecipe] = useState<RecipeData | null>(null);

  const fetchRecipe = useCallback(async () => {
    if (!mealId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await getRecipe(mealId);
      setRecipe(data as RecipeData);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load recipe. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [mealId]);

  useEffect(() => {
    if (!isOpen || !mealId) return;
    let active = true;
    getRecipe(mealId)
      .then((data) => {
        if (active) {
          setRecipe(data as RecipeData);
          setError(null);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'Failed to load recipe. Please try again.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, mealId]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-gray-900/60 backdrop-blur-sm transition-opacity" 
        onClick={onClose}
      />

      {/* Modal Container */}
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh] animate-in fade-in zoom-in duration-200">
        
        {/* Header */}
        <div className="px-6 py-5 border-b border-gray-100 flex items-center justify-between bg-white sticky top-0 z-10">
          <div>
            <h2 className="text-xl font-bold text-gray-800 tracking-tight">
              {loading ? 'Preparing Recipe...' : recipe?.title || mealName || 'Recipe'}
            </h2>
            {!loading && recipe && (
              <div className="flex items-center gap-3 mt-1">
                <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                  {recipe.prep_time}
                </span>
                <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                  {recipe.difficulty}
                </span>
              </div>
            )}
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-full hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <div className="w-12 h-12 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin" />
              <p className="text-sm text-gray-500 font-medium">Curating your medical-grade recipe...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 rounded-2xl p-6 text-center space-y-4">
              <p className="text-red-600 font-medium">{error}</p>
              <button 
                onClick={fetchRecipe}
                className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors"
              >
                Retry Generation
              </button>
            </div>
          ) : recipe ? (
            <>
              {/* Description & Health Benefits */}
              <section className="space-y-3">
                <p className="text-gray-600 leading-relaxed">
                  {recipe.description}
                </p>
                <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100/50">
                  <h3 className="text-xs font-bold text-emerald-800 uppercase tracking-wider mb-2 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clipRule="evenodd" />
                    </svg>
                    Why this works for you
                  </h3>
                  <p className="text-sm text-emerald-700 leading-relaxed">
                    {recipe.why_this_works}
                  </p>
                </div>
              </section>

              {/* Nutrition Bar */}
              <div className="grid grid-cols-5 gap-2 bg-gray-50 rounded-2xl p-3 border border-gray-100">
                {[
                  { label: 'Calories', val: `${recipe.nutrition.calories} kcal` },
                  { label: 'Protein', val: `${recipe.nutrition.protein} g` },
                  { label: 'Carbs', val: `${recipe.nutrition.carbs} g` },
                  { label: 'Fat', val: `${recipe.nutrition.fat} g` },
                  { label: 'Added Sugar', val: recipe.nutrition.added_sugar == null ? 'unknown' : `${recipe.nutrition.added_sugar} g` },
                ].map((n) => (
                  <div key={n.label} className="text-center">
                    <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tighter">{n.label}</p>
                    <p className="text-sm font-bold text-gray-800">{n.val}</p>
                  </div>
                ))}
              </div>

              {/* Ingredients */}
              <section>
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-emerald-500 rounded-full" />
                  Ingredients
                </h3>
                <ul className="grid grid-cols-1 gap-2">
                  {recipe.ingredients.map((ing, idx) => (
                    <li key={idx} className="flex items-start gap-3 text-sm text-gray-600 bg-gray-50/50 rounded-xl px-3 py-2 border border-gray-50">
                      <span className="text-emerald-500 font-bold mt-0.5">•</span>
                      {ing}
                    </li>
                  ))}
                </ul>
              </section>

              {/* Cooking Steps */}
              <section>
                <h3 className="text-sm font-bold text-gray-800 uppercase tracking-wider mb-4 flex items-center gap-2">
                  <span className="w-1.5 h-4 bg-emerald-500 rounded-full" />
                  Cooking Method
                </h3>
                <div className="space-y-4">
                  {recipe.steps.map((step, idx) => (
                    <div key={idx} className="flex gap-4">
                      <span className="flex-shrink-0 w-6 h-6 rounded-full bg-emerald-100 text-emerald-700 text-xs font-bold flex items-center justify-center">
                        {idx + 1}
                      </span>
                      <p className="text-sm text-gray-600 leading-relaxed pt-0.5">
                        {step}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              {/* Tips */}
              {recipe.tips && recipe.tips.length > 0 && (
                <section className="bg-blue-50 rounded-2xl p-5 border border-blue-100/50">
                  <h3 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Chef&apos;s Notes &amp; Wellness Tips
                  </h3>
                  <ul className="space-y-2">
                    {recipe.tips.map((tip, idx) => (
                      <li key={idx} className="text-sm text-blue-700 flex gap-2">
                        <span className="opacity-50 text-xs mt-0.5">•</span>
                        {tip}
                      </li>
                    ))}
                  </ul>
                </section>
              )}
            </>
          ) : null}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center">
          <p className="text-[10px] text-gray-400 font-medium italic">
            Medically reviewed AI instructions for your specific profile.
          </p>
          <button 
            onClick={onClose}
            className="px-6 py-2 bg-gray-800 text-white rounded-xl text-sm font-bold hover:bg-gray-900 transition-all shadow-md active:scale-95"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
}
