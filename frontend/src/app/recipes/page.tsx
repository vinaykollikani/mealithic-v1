'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Utensils, AlertCircle, RotateCw, Loader2 } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { generateRecipe, getWeeklyPlan, RecipeResponse } from '@/services/api';
import AuthGuard from '@/components/AuthGuard';

interface MealRow {
  item_id: number;
  meal_id: number;
  day_number: number;
  type: string;
  name: string;
  items: string[];
  kcal: number;
  p: number;
  c: number;
  f: number;
}

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export default function RecipesPage() {
  const [meals, setMeals] = useState<MealRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<RecipeResponse | null>(null);
  const [recipeOpen, setRecipeOpen] = useState(false);
  const [recipeLoading, setRecipeLoading] = useState(false);
  const [recipeError, setRecipeError] = useState<string | null>(null);

  const loadMeals = async () => {
    setLoading(true);
    setError(null);
    try {
      // api.ts handle() already unwraps json.data
      const weekly = await getWeeklyPlan();
      const rows: MealRow[] = [];
      for (const item of weekly?.meal_plan_items || []) {
        const m = item.meals;
        if (!m) continue;
        rows.push({
          item_id: item.item_id,
          meal_id: m.meal_id,
          day_number: item.day_number,
          type: (item.meal_type || 'meal').replace(/_/g, ' '),
          name: m.name,
          items: Array.isArray(m.item_names) ? m.item_names : [],
          kcal: m.total_calories || 0,
          p: m.total_protein || 0,
          c: m.total_carbs || 0,
          f: m.total_fat || 0,
        });
      }
      setMeals(rows);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Could not load your meal plan.';
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    getWeeklyPlan()
      .then((weekly) => {
        if (!active) return;
        const rows: MealRow[] = [];
        for (const item of weekly?.meal_plan_items || []) {
          const m = item.meals;
          if (!m) continue;
          rows.push({
            item_id: item.item_id,
            meal_id: m.meal_id,
            day_number: item.day_number,
            type: (item.meal_type || 'meal').replace(/_/g, ' '),
            name: m.name,
            items: Array.isArray(m.item_names) ? m.item_names : [],
            kcal: m.total_calories || 0,
            p: m.total_protein || 0,
            c: m.total_carbs || 0,
            f: m.total_fat || 0,
          });
        }
        setMeals(rows);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Could not load your meal plan.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleViewRecipe = async (meal: MealRow) => {
    setRecipeOpen(true);
    setRecipeLoading(true);
    setRecipeError(null);
    setSelectedRecipe(null);
    try {
      const recipe = await generateRecipe(meal.meal_id);
      if (!recipe || !Array.isArray(recipe.ingredients) || !Array.isArray(recipe.steps)) {
        throw new Error('Invalid recipe format returned by server');
      }
      setSelectedRecipe(recipe);
    } catch (err: unknown) {
      setRecipeError(err instanceof Error ? err.message : 'Recipe not available.');
    } finally {
      setRecipeLoading(false);
    }
  };

  const mealsByDay = meals.reduce<Record<string, MealRow[]>>((acc, meal) => {
    const day = DAY_NAMES[(meal.day_number - 1) % 7] || 'Day';
    if (!acc[day]) acc[day] = [];
    acc[day].push(meal);
    return acc;
  }, {});

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background flex font-sans text-foreground">
        <Sidebar activePage="recipes" />

        <main className="flex-1 md:ml-55 pt-20 md:pt-8 p-4 sm:p-6 lg:p-10 w-full">
          <div className="max-w-5xl mx-auto space-y-6">
            <header>
              <h1 className="text-2xl font-bold">Recipes</h1>
              <p className="text-sm text-foreground/60">Ingredients, steps, and nutrition for each meal in your plan.</p>
            </header>

            {error && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700 flex items-center justify-between gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
                <Button variant="outline" size="sm" onClick={loadMeals} className="gap-1.5">
                  <RotateCw className="w-3.5 h-3.5" /> Retry
                </Button>
              </div>
            )}

            {loading ? (
              <div className="flex justify-center py-20"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : meals.length === 0 ? (
              <Card className="border-border max-w-md">
                <CardContent className="p-8 text-center space-y-4">
                  <Utensils className="w-8 h-8 mx-auto text-foreground/40" />
                  <div>
                    <h2 className="font-semibold">No recipes yet</h2>
                    <p className="text-sm text-foreground/60 mt-1">Generate a meal plan to browse recipes.</p>
                  </div>
                  <Link href="/meal-plan">
                    <Button>Go to Meal Plan</Button>
                  </Link>
                </CardContent>
              </Card>
            ) : (
              Object.entries(mealsByDay).map(([day, dayMeals]) => (
                <section key={day} className="space-y-3">
                  <h2 className="text-lg font-semibold border-b border-border pb-2">{day}</h2>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {dayMeals.map(meal => (
                      <Card
                        key={meal.item_id}
                        className="border-border hover:border-primary cursor-pointer transition-colors"
                        onClick={() => handleViewRecipe(meal)}
                      >
                        <CardHeader className="pb-2">
                          <span className="text-xs uppercase text-foreground/60 font-medium">{meal.type}</span>
                          <CardTitle className="text-base">{meal.name}</CardTitle>
                        </CardHeader>
                        <CardContent className="flex gap-3 text-xs text-foreground/70">
                          <span>{Math.round(meal.kcal)} kcal</span>
                          <span>P {Math.round(meal.p)}g</span>
                          <span>C {Math.round(meal.c)}g</span>
                          <span>F {Math.round(meal.f)}g</span>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </section>
              ))
            )}
          </div>
        </main>

        <Dialog open={recipeOpen} onOpenChange={setRecipeOpen}>
          <DialogContent className="sm:max-w-lg max-h-[85vh] overflow-y-auto bg-card">
            <DialogHeader>
              <DialogTitle>{recipeLoading ? 'Loading recipe…' : selectedRecipe?.title || 'Recipe'}</DialogTitle>
            </DialogHeader>
            {recipeLoading ? (
              <div className="flex justify-center py-10"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : recipeError ? (
              <p className="text-sm text-red-600 py-4">{recipeError}</p>
            ) : selectedRecipe ? (
              <div className="space-y-4 text-sm">
                {selectedRecipe.description && <p className="text-foreground/70">{selectedRecipe.description}</p>}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                  <div className="p-2 rounded bg-muted"><div className="text-xs text-foreground/60">Calories</div><div className="font-semibold">{Math.round(selectedRecipe.nutrition.calories)} kcal</div></div>
                  <div className="p-2 rounded bg-muted"><div className="text-xs text-foreground/60">Protein</div><div className="font-semibold">{Math.round(selectedRecipe.nutrition.protein)}g</div></div>
                  <div className="p-2 rounded bg-muted"><div className="text-xs text-foreground/60">Carbs</div><div className="font-semibold">{Math.round(selectedRecipe.nutrition.carbs)}g</div></div>
                  <div className="p-2 rounded bg-muted"><div className="text-xs text-foreground/60">Fat</div><div className="font-semibold">{Math.round(selectedRecipe.nutrition.fat)}g</div></div>
                </div>
                <p className="text-xs text-foreground/60">
                  Sodium: {Math.round(selectedRecipe.nutrition.sodium ?? 0)} mg · Added sugar:{' '}
                  {selectedRecipe.nutrition.added_sugar == null ? 'unknown' : `${selectedRecipe.nutrition.added_sugar} g`}
                  {!selectedRecipe.generated_by_ai ? ' · Deterministic fallback recipe' : ''}
                </p>
                <div>
                  <h3 className="font-semibold mb-1.5">Ingredients</h3>
                  <ul className="list-disc pl-5 space-y-1">
                    {selectedRecipe.ingredients.map((ing, i) => <li key={i}>{ing}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="font-semibold mb-1.5">Steps</h3>
                  <ol className="list-decimal pl-5 space-y-1">
                    {selectedRecipe.steps.map((step, i) => <li key={i}>{step}</li>)}
                  </ol>
                </div>
                {selectedRecipe.why_this_works && (
                  <div className="p-3 rounded-lg bg-muted text-xs">
                    <span className="font-semibold">Why this fits: </span>
                    {selectedRecipe.why_this_works}
                  </div>
                )}
              </div>
            ) : null}
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
}
