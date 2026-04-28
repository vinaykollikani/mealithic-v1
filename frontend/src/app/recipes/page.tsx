"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { 
  LayoutDashboard, Utensils, ChevronLeft, AlertCircle, Check, 
  Flame, Beef, Wheat, Droplets, Clock, Stethoscope, RotateCw
} from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { generateRecipe, getWeeklyPlan } from "@/services/api";
import AuthGuard from "@/components/AuthGuard";

const ensureArray = (val: any) => {
  if (Array.isArray(val)) return val;
  if (typeof val === 'string' && val.trim()) {
    return val.split('\n').map(s => s.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
  }
  return [];
};

// Toast Component
const Toast = ({ message, type, onClose }: any) => {
  React.useEffect(() => {
    const timer = setTimeout(onClose, 4000);
    return () => clearTimeout(timer);
  }, [onClose]);

  const bgColor = type === 'success' ? 'bg-card border-border text-secondary' : 'bg-card border-red-200 text-red-700';

  return (
    <div className={`fixed bottom-6 right-6 border rounded-lg p-4 flex items-center gap-3 shadow-lg ${bgColor} z-50 max-w-sm`}>
      {type === 'success' ? <Check className="w-5 h-5 shrink-0" /> : <AlertCircle className="w-5 h-5 shrink-0" />}
      <span className="text-sm font-medium">{message}</span>
    </div>
  );
};

export default function RecipesPage() {
  const [meals, setMeals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedRecipe, setSelectedRecipe] = useState<any>(null);
  const [recipeLoading, setRecipeLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    loadMeals();
  }, []);

  const loadMeals = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: weekly } = await getWeeklyPlan();
      
      if (weekly?.meal_plan_items) {
        const allMeals: any[] = [];
        weekly.meal_plan_items.forEach((item: any) => {
          if (item.meals && !item.meals.name && typeof item.meals === 'object' && Object.keys(item.meals).some(k => ['breakfast', 'lunch', 'dinner', 'snack'].includes(k))) {
            Object.entries(item.meals).forEach(([type, mealData]: any) => {
              allMeals.push({
                ...mealData,
                item_id: item.item_id,
                meal_id: mealData.meal_id || Math.floor(Math.random() * 10000),
                plan_id: item.plan_id,
                type: type.toUpperCase(),
                day_number: item.day_number,
                kcal: mealData.total_calories || mealData.calories || 0,
                p: mealData.total_protein || mealData.protein || 0,
                c: mealData.total_carbs || mealData.carbs || 0,
                f: mealData.total_fat || mealData.fat || 0,
              });
            });
          } else {
            allMeals.push({
              ...item.meals,
              item_id: item.item_id,
              meal_id: item.meals?.meal_id,
              plan_id: item.plan_id,
              type: (item.meal_type || "Meal").toUpperCase(),
              day_number: item.day_number,
              kcal: item.meals?.total_calories || 0,
              p: item.meals?.total_protein || 0,
              c: item.meals?.total_carbs || 0,
              f: item.meals?.total_fat || 0,
            });
          }
        });
        setMeals(allMeals);
      }
    } catch (err: any) {
      console.error('Failed to load meals:', err);
      setError('Could not load your meal plan. Please try refreshing.');
    } finally {
      setLoading(false);
    }
  };

  const handleViewRecipe = async (meal: any) => {
    setRecipeLoading(true);
    setSelectedRecipe({ ...meal, loading: true, error: null });
    try {
      console.log(`[RecipesPage] Fetching recipe for meal_id: ${meal.meal_id}`);
      const { data: recipe } = await generateRecipe(meal.meal_id);
      
      if (recipe && recipe.ingredients && recipe.steps) {
        console.log(`[RecipesPage] Recipe loaded successfully`);
        setSelectedRecipe({ 
          ...meal, 
          ...recipe,
          loading: false,
          error: null 
        });
      } else {
        throw new Error('Invalid recipe format');
      }
    } catch (err: any) {
      console.error(`[RecipesPage] Failed to load recipe:`, err?.message);
      setSelectedRecipe({ 
        ...meal,
        loading: false,
        error: true,
        errorMessage: 'Recipe not available. Please try again later.'
      });
      setToast({ message: 'Failed to load recipe', type: 'error' });
    } finally {
      setRecipeLoading(false);
    }
  };

  const dayNames = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const mealsByDay = meals.reduce((acc: any, meal: any) => {
    const day = dayNames[meal.day_number - 1] || 'Unknown';
    if (!acc[day]) acc[day] = [];
    acc[day].push(meal);
    return acc;
  }, {});

  return (
    <AuthGuard>
      <div className="min-h-screen bg-transparent flex font-sans text-foreground">
        <Sidebar activePage="recipes" />

        <main className="flex-1 md:ml-[220px] p-6 lg:p-10 w-full">
          {/* Header */}
          <header className="mb-10 flex items-center gap-4">
            <Link href="/dashboard" className="p-2 hover:bg-muted rounded-full transition-colors">
              <ChevronLeft className="w-5 h-5 text-foreground-muted" />
            </Link>
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-muted/50 rounded-lg flex items-center justify-center">
                <Utensils className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold font-poppins text-foreground">Recipe Box</h1>
                <p className="text-foreground-muted text-sm mt-1">Your personalized meal recipes</p>
              </div>
            </div>
          </header>

          {error && (
            <div className="bg-card border border-red-200 rounded-2xl p-6 mb-10 text-red-700 flex items-center justify-between">
              <div>
                <p className="font-bold text-lg mb-1">Failed to Load</p>
                <p className="text-sm opacity-90">{error}</p>
              </div>
              <Button 
                onClick={loadMeals}
                className="bg-card hover:bg-card text-red-700 border border-red-200 font-bold px-6 py-2 rounded-xl"
              >
                <RotateCw className="w-4 h-4 mr-2" /> Retry
              </Button>
            </div>
          )}

          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-4">
              <div className="w-12 h-12 border-4 border-border border-t-teal-600 rounded-full animate-spin"></div>
              <p className="font-bold text-foreground-muted uppercase tracking-widest text-sm">Loading recipes...</p>
            </div>
          ) : meals.length === 0 ? (
            <div className="bg-card p-12 rounded-3xl shadow-sm border border-border space-y-6 text-center max-w-md mx-auto">
              <div className="w-20 h-20 bg-background rounded-full flex items-center justify-center mx-auto">
                <Utensils className="w-10 h-10 text-primary" />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-foreground mb-2">No Recipes Yet</h2>
                <p className="text-foreground-muted">Generate recipes from your meal plan to see them here.</p>
              </div>
              <Link href="/meal-plan">
                <Button className="w-full bg-primary hover:bg-primary text-white font-bold py-3 rounded-xl">
                  View Meal Plan
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-8">
              {Object.entries(mealsByDay).map(([day, dayMeals]: [string, any]) => (
                <div key={day}>
                  <h2 className="text-xl font-bold font-poppins text-foreground mb-4 pb-2 border-b-2 border-border">
                    {day}
                  </h2>
                  <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {dayMeals.map((meal: any, idx: number) => (
                      <Card 
                        key={idx} 
                        className="shadow-sm border-border overflow-hidden bg-card hover:border-border hover:shadow-lg transition-all group cursor-pointer"
                        onClick={() => handleViewRecipe(meal)}
                      >
                        <CardHeader className="pb-4 bg-linear-to-br from-teal-50 to-blue-50 border-b border-border">
                          <div className="flex items-start justify-between mb-3">
                            <span className={`text-[10px] font-black px-2.5 py-1 rounded-md tracking-wider uppercase ${
                              meal.type === 'BREAKFAST' ? 'bg-amber-100 text-amber-700' :
                              meal.type === 'LUNCH' ? 'bg-muted text-secondary' :
                              meal.type === 'DINNER' ? 'bg-purple-100 text-purple-700' :
                              'bg-muted text-foreground-muted'
                            }`}>
                              {meal.type}
                            </span>
                          </div>
                          <CardTitle className="text-lg font-bold font-poppins text-foreground group-hover:text-primary transition-colors line-clamp-2">
                            {meal.items && meal.items.length > 0 
                              ? meal.items.map((i: any) => typeof i === 'string' ? i : i.name).join(' + ')
                              : meal.name || 'Recipe'}
                          </CardTitle>
                        </CardHeader>
                        
                        <CardContent className="p-6">
                          <div className="space-y-4">
                            {/* Nutrition Grid */}
                            <div className="grid grid-cols-4 gap-2">
                              <div className="text-center p-2 rounded-lg bg-orange-50 border border-orange-100">
                                <div className="text-[10px] font-black text-secondary uppercase">Kcal</div>
                                <div className="text-sm font-bold text-orange-700">{Math.round(meal.kcal)}</div>
                              </div>
                              <div className="text-center p-2 rounded-lg bg-card border border-border">
                                <div className="text-[10px] font-black text-primary uppercase">Pro</div>
                                <div className="text-sm font-bold text-primary">{Math.round(meal.p)}g</div>
                              </div>
                              <div className="text-center p-2 rounded-lg bg-card border border-border">
                                <div className="text-[10px] font-black text-secondary uppercase">Carb</div>
                                <div className="text-sm font-bold text-secondary">{Math.round(meal.c)}g</div>
                              </div>
                              <div className="text-center p-2 rounded-lg bg-amber-50 border border-amber-100">
                                <div className="text-[10px] font-black text-amber-600 uppercase">Fat</div>
                                <div className="text-sm font-bold text-amber-700">{Math.round(meal.f)}g</div>
                              </div>
                            </div>

                            {/* View Recipe Button */}
                            <Button 
                              onClick={() => handleViewRecipe(meal)}
                              className="w-full bg-card hover:bg-primary text-white font-bold py-2 rounded-xl transition-all active:scale-95"
                            >
                              View Recipe
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>

        {/* Recipe Detail Modal */}
        <Dialog open={!!selectedRecipe} onOpenChange={(open) => !open && setSelectedRecipe(null)}>
          <DialogContent className="max-w-2xl bg-card border border-border shadow-2xl rounded-[2rem] overflow-hidden p-0 gap-0">
            <div className="bg-linear-to-br from-teal-50 to-white px-8 py-10 border-b border-border">
              <div className="inline-block px-3 py-1 bg-muted/50 text-primary text-[10px] font-black uppercase tracking-widest rounded-full mb-4">
                {selectedRecipe?.type || 'RECIPE'}
              </div>
              <DialogTitle className="font-poppins text-3xl font-black text-foreground leading-tight">
                {selectedRecipe?.name}
              </DialogTitle>
            </div>
            
            <div className="px-8 py-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
              {selectedRecipe?.loading ? (
                <div className="flex flex-col justify-center items-center py-20 text-foreground-muted gap-4">
                   <div className="w-12 h-12 border-4 border-border border-t-teal-600 rounded-full animate-spin"></div>
                   <p className="font-bold text-sm uppercase tracking-widest">Optimizing Recipe...</p>
                </div>
              ) : selectedRecipe?.error ? (
                <div className="flex flex-col justify-center items-center py-20 gap-6">
                  <div className="w-16 h-16 bg-card rounded-full flex items-center justify-center">
                    <AlertCircle className="w-8 h-8 text-red-500" />
                  </div>
                  <div className="text-center space-y-2">
                    <h5 className="font-bold text-lg text-foreground">Recipe Not Available</h5>
                    <p className="text-sm text-foreground-muted">{selectedRecipe?.errorMessage || 'Failed to generate recipe.'}</p>
                  </div>
                  <Button 
                    onClick={() => handleViewRecipe(selectedRecipe)}
                    className="bg-primary hover:bg-primary text-white font-bold px-6 py-2 rounded-xl"
                  >
                    Try Again
                  </Button>
                </div>
              ) : (
                <div className="space-y-10">
                  {/* Nutrition Facts */}
                  {selectedRecipe?.nutrition && (
                    <section className="bg-linear-to-br from-teal-50 to-blue-50 rounded-2xl p-6 border border-border">
                      <h4 className="font-bold text-foreground mb-4 text-lg">Nutrition Facts</h4>
                      <div className="grid grid-cols-4 gap-4">
                        <div className="text-center p-3 bg-card rounded-xl border border-border">
                          <div className="text-[11px] font-black text-foreground-muted uppercase tracking-tighter mb-1">Calories</div>
                          <div className="text-lg font-bold text-secondary">{Math.round(selectedRecipe.nutrition.calories || 0)}</div>
                          <div className="text-[10px] text-foreground-muted mt-1">kcal</div>
                        </div>
                        <div className="text-center p-3 bg-card rounded-xl border border-border">
                          <div className="text-[11px] font-black text-foreground-muted uppercase tracking-tighter mb-1">Protein</div>
                          <div className="text-lg font-bold text-primary">{Math.round(selectedRecipe.nutrition.protein || 0)}</div>
                          <div className="text-[10px] text-foreground-muted mt-1">g</div>
                        </div>
                        <div className="text-center p-3 bg-card rounded-xl border border-border">
                          <div className="text-[11px] font-black text-foreground-muted uppercase tracking-tighter mb-1">Carbs</div>
                          <div className="text-lg font-bold text-secondary">{Math.round(selectedRecipe.nutrition.carbs || 0)}</div>
                          <div className="text-[10px] text-foreground-muted mt-1">g</div>
                        </div>
                        <div className="text-center p-3 bg-card rounded-xl border border-amber-100">
                          <div className="text-[11px] font-black text-foreground-muted uppercase tracking-tighter mb-1">Fat</div>
                          <div className="text-lg font-bold text-amber-600">{Math.round(selectedRecipe.nutrition.fat || 0)}</div>
                          <div className="text-[10px] text-foreground-muted mt-1">g</div>
                        </div>
                      </div>
                    </section>
                  )}

                  {/* Ingredients */}
                  <section>
                    <h4 className="font-bold text-foreground mb-6 text-xl flex items-center gap-3">
                      <div className="w-8 h-8 bg-muted/50 rounded-lg flex items-center justify-center">
                        <Utensils className="w-4 h-4 text-primary" />
                      </div>
                      Ingredients
                    </h4>
                    <ul className="grid sm:grid-cols-2 gap-4">
                      {ensureArray(selectedRecipe?.ingredients).map((ing: string, i: number) => (
                        <li key={i} className="flex items-center gap-3 p-3 bg-transparent rounded-xl text-foreground-muted text-sm font-medium">
                          <Check className="w-4 h-4 text-secondary shrink-0" />
                          <span>{ing}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  {/* Preparation Steps */}
                  <section>
                    <h4 className="font-bold text-foreground mb-6 text-xl flex items-center gap-3">
                       <div className="w-8 h-8 bg-muted/50 rounded-lg flex items-center justify-center text-primary font-black text-sm">
                        #
                      </div>
                      Preparation Steps
                    </h4>
                    <div className="space-y-6">
                      {ensureArray(selectedRecipe?.steps).map((step: string, i: number) => (
                        <div key={i} className="flex gap-4 group">
                          <div className="flex items-center justify-center w-8 h-8 rounded-full bg-muted text-foreground-muted font-black text-xs shrink-0 group-hover:bg-primary group-hover:text-white transition-colors">
                            {i + 1}
                          </div>
                          <p className="text-foreground-muted leading-relaxed pt-1 font-medium">{step}</p>
                        </div>
                      ))}
                    </div>
                  </section>

                  {/* Medical Reasoning */}
                  <div className="bg-primary rounded-[1.5rem] p-8 text-white relative overflow-hidden shadow-xl shadow-teal-600/20 group">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-card/10 rounded-full -mr-16 -mt-16 blur-3xl group-hover:bg-card/20 transition-all"></div>
                    <h4 className="font-black text-sm uppercase tracking-widest mb-3 flex items-center gap-2">
                       <Stethoscope className="w-5 h-5 text-muted-foreground" /> Medical Reasoning
                    </h4>
                    <p className="text-muted-foreground leading-relaxed font-medium">
                      {selectedRecipe?.health_explanation || 'This meal is clinically designed to support your nutritional health goals.'}
                    </p>
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-6 border-t border-border bg-transparent/50 flex justify-end">
               <Button 
                onClick={() => setSelectedRecipe(null)}
                className="bg-card hover:bg-muted text-foreground border border-border font-bold px-8 rounded-xl"
               >
                 Done
               </Button>
            </div>
          </DialogContent>
        </Dialog>

        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </div>
    </AuthGuard>
  );
}
