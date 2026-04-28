// frontend/src/app/insights/page.tsx
"use client";

import React, { useState, useEffect } from "react";
import {
  CheckCircle2, XCircle, TrendingUp, AlertTriangle, Stethoscope, Loader2,
} from "lucide-react";
import Sidebar from "@/components/Sidebar";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AuthGuard from "@/components/AuthGuard";
import { getLoggedMeals, getNutritionExplanation, getWeeklyPlan } from "@/services/api";

interface DayMacros {
  day: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

export default function InsightsPage() {
  const [calorieTrendData, setCalorieTrendData]   = useState<any[]>([]);
  const [weeklyMacrosData, setWeeklyMacrosData]   = useState<DayMacros[]>([]);
  const [macroData,        setMacroData]           = useState<any[]>([]);
  const [calorieTarget,    setCalorieTarget]       = useState<number>(2000);
  const [conditions,       setConditions]          = useState<any[]>([]);
  const [goalPercentage,   setGoalPercentage]      = useState<number>(0);
  const [loading,          setLoading]             = useState(true);
  const [error,            setError]               = useState<string | null>(null);

  useEffect(() => {
    async function loadInsights() {
      try {
        setLoading(true);

        // Load last 7 days of logged meals + nutrition explanation in parallel
        const [explanationRes, weeklyPlanRes] = await Promise.all([
          getNutritionExplanation(),
          getWeeklyPlan(),
        ]);

        const explanation  = explanationRes?.data;
        const weeklyPlan   = weeklyPlanRes?.data;

        // Set calorie target from explanation
        const target = explanation?.final_calorie_target || 2000;
        setCalorieTarget(target);
        setConditions(explanation?.active_conditions || []);

        // Build calorie trend from weekly plan stats
        const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        if (weeklyPlan?.weekly_stats && Array.isArray(weeklyPlan.weekly_stats)) {
          const trend = weeklyPlan.weekly_stats.map((s: any) => ({
            day:      s.day,
            calories: s.calories || 0,
          }));
          setCalorieTrendData(trend);

          // Compute weekly macro data from meal plan items
          const macrosByDay: Record<string, DayMacros> = {};
          (weeklyPlan.meal_plan_items || []).forEach((item: any) => {
            const dayNum  = item.day_number || 1;
            const dayName = dayNames[(dayNum - 1) % 7] || 'Mon';
            if (!macrosByDay[dayName]) {
              macrosByDay[dayName] = { day: dayName, calories: 0, protein: 0, carbs: 0, fat: 0 };
            }
            
            if (item.meals && typeof item.meals === 'object' && !item.meals.name && Object.keys(item.meals).some(k => ['breakfast', 'lunch', 'dinner', 'snack'].includes(k))) {
              // New nested object format
              Object.values(item.meals).forEach((mealData: any) => {
                macrosByDay[dayName].calories += mealData.total_calories || mealData.calories || 0;
                macrosByDay[dayName].protein  += mealData.total_protein  || mealData.protein || 0;
                macrosByDay[dayName].carbs    += mealData.total_carbs    || mealData.carbs || 0;
                macrosByDay[dayName].fat      += mealData.total_fat      || mealData.fat || 0;
              });
            } else {
              // Old flat format
              const meal = item.meals || {};
              macrosByDay[dayName].calories += meal.total_calories || meal.calories || 0;
              macrosByDay[dayName].protein  += meal.total_protein  || meal.protein || 0;
              macrosByDay[dayName].carbs    += meal.total_carbs    || meal.carbs || 0;
              macrosByDay[dayName].fat      += meal.total_fat      || meal.fat || 0;
            }
          });

          const orderedMacros = dayNames
            .filter(d => macrosByDay[d])
            .map(d => ({
              ...macrosByDay[d],
              protein: Math.round(macrosByDay[d].protein),
              carbs:   Math.round(macrosByDay[d].carbs),
              fat:     Math.round(macrosByDay[d].fat),
            }));
          setWeeklyMacrosData(orderedMacros);

          // Compute average macro distribution
          if (orderedMacros.length > 0) {
            const avg = orderedMacros.reduce(
              (acc, d) => ({ protein: acc.protein + d.protein, carbs: acc.carbs + d.carbs, fat: acc.fat + d.fat }),
              { protein: 0, carbs: 0, fat: 0 }
            );
            const n = orderedMacros.length;
            const totalMacroG = (avg.protein + avg.carbs + avg.fat) / n;
            if (totalMacroG > 0) {
              setMacroData([
                { name: 'Protein', value: Math.round((avg.protein / n / totalMacroG) * 100), color: '#3B82F6' },
                { name: 'Carbs',   value: Math.round((avg.carbs   / n / totalMacroG) * 100), color: '#22C55E' },
                { name: 'Fat',     value: Math.round((avg.fat     / n / totalMacroG) * 100), color: '#F97316' },
              ]);
            }
          }

          // Weekly goal percentage: days where calories were within 10% of target
          const daysOnTrack = trend.filter((d: any) => d.calories > 0 && Math.abs(d.calories - target) / target <= 0.10).length;
          const daysWithData = trend.filter((d: any) => d.calories > 0).length;
          setGoalPercentage(daysWithData > 0 ? Math.round((daysOnTrack / daysWithData) * 100) : 0);
        }

      } catch (err: any) {
        setError(err?.response?.data?.error || 'Failed to load insights');
      } finally {
        setLoading(false);
      }
    }

    loadInsights();
  }, []);

  if (loading) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-primary flex font-sans">
          <Sidebar activePage="insights" />
          <main className="flex-1 md:ml-[220px] flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 text-primary animate-spin" />
              <p className="text-foreground-muted font-medium">Loading your insights...</p>
            </div>
          </main>
        </div>
      </AuthGuard>
    );
  }

  if (error) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-primary flex font-sans">
          <Sidebar activePage="insights" />
          <main className="flex-1 md:ml-[220px] flex items-center justify-center">
            <div className="text-center">
              <p className="text-red-500 font-medium mb-2">{error}</p>
              <p className="text-foreground-muted text-sm">Generate a meal plan first to see insights.</p>
            </div>
          </main>
        </div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-primary flex font-sans text-foreground">
        <Sidebar activePage="insights" />
        <main className="flex-1 md:ml-[220px] p-6 lg:p-10 w-full max-w-7xl mx-auto">
          <header className="mb-8">
            <h1 className="text-3xl font-bold font-poppins text-foreground">Nutrition Insights</h1>
            <p className="text-foreground-muted mt-1">Analytics based on your current meal plan.</p>
          </header>

          {/* Conditions badge row */}
          {conditions.length > 0 && (
            <div className="flex flex-wrap gap-2 mb-6">
              {conditions.map((c: any) => (
                <span key={c.name} className="px-3 py-1 bg-background text-primary rounded-full text-sm font-medium border border-border">
                  <Stethoscope className="w-3 h-3 inline mr-1" />{c.name}
                </span>
              ))}
            </div>
          )}

          <div className="grid lg:grid-cols-3 gap-6 mb-8">
            {/* Calorie Trend */}
            <Card className="lg:col-span-2 shadow-sm border-border bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="font-poppins text-lg text-foreground">
                  Calorie Trend (This Week's Plan)
                </CardTitle>
              </CardHeader>
              <CardContent className="h-[300px] w-full p-0 sm:p-6 sm:pt-0">
                {calorieTrendData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-foreground-muted text-sm">
                    No meal plan data yet. Generate a plan to see your calorie trend.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={calorieTrendData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} dy={10} />
                      <YAxis domain={[0, Math.max(calorieTarget * 1.3, 500)]} axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} dx={-10} />
                      <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <ReferenceLine
                        y={calorieTarget}
                        stroke="#0D9488"
                        strokeDasharray="4 4"
                        label={{ position: 'top', value: `Target ${calorieTarget} kcal`, fill: '#0D9488', fontSize: 12 }}
                      />
                      <Line type="monotone" dataKey="calories" stroke="#22C55E" strokeWidth={3} dot={{ r: 5, fill: '#22C55E', strokeWidth: 2, stroke: '#FFFFFF' }} activeDot={{ r: 8 }} />
                    </LineChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Goal Progress */}
            <Card className="shadow-sm border-border bg-card relative overflow-hidden">
              <div className="absolute -top-12 -right-12 w-32 h-32 bg-primary/10 rounded-full blur-2xl" />
              <CardHeader>
                <CardTitle className="font-poppins text-lg text-foreground">Weekly Goal Progress</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center justify-center p-6 pt-0">
                <div className="relative w-48 h-48 my-2">
                  <svg className="w-full h-full transform -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="transparent" className="stroke-border" strokeWidth="10" />
                    <circle
                      cx="50" cy="50" r="40" fill="transparent"
                      className="stroke-primary transition-all duration-1000 ease-out"
                      strokeWidth="10" strokeLinecap="round"
                      strokeDasharray="251.2"
                      strokeDashoffset={251.2 - (251.2 * goalPercentage) / 100}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-4xl font-bold font-poppins text-foreground">{goalPercentage}%</span>
                    <span className="text-xs font-medium text-foreground-muted mt-1">On Target</span>
                  </div>
                </div>
                <p className="text-sm text-foreground-muted mt-4 text-center">
                  {goalPercentage >= 70
                    ? "You are on track to meet your clinical metabolic targets!"
                    : "Keep logging meals to improve your goal tracking."}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Macro Charts */}
          <div className="grid lg:grid-cols-2 gap-6 mb-8">
            <Card className="shadow-sm border-border bg-card">
              <CardHeader className="pb-2">
                <CardTitle className="font-poppins text-lg text-foreground">Weekly Macro Volume</CardTitle>
              </CardHeader>
              <CardContent className="h-[300px] w-full p-0 sm:p-6 sm:pt-0">
                {weeklyMacrosData.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-foreground-muted text-sm">No data yet.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={weeklyMacrosData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                      <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} dy={10} />
                      <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B', fontSize: 12 }} dx={-10} />
                      <Tooltip cursor={{ fill: '#F8FAFC' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }} />
                      <Bar dataKey="protein" name="Protein" fill="#3B82F6" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="carbs"   name="Carbs"   fill="#22C55E" radius={[2, 2, 0, 0]} />
                      <Bar dataKey="fat"     name="Fat"     fill="#F97316" radius={[2, 2, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </CardContent>
            </Card>

            {/* Macro Distribution Donut */}
            <Card className="shadow-sm border-border bg-card relative">
              <CardHeader className="pb-2">
                <CardTitle className="font-poppins text-lg text-foreground">Macronutrient Distribution</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col lg:flex-row items-center justify-center p-6 h-[300px]">
                {macroData.length === 0 ? (
                  <div className="text-foreground-muted text-sm">No data yet.</div>
                ) : (
                  <>
                    <div className="w-full lg:w-1/2 h-full flex justify-center items-center">
                      <ResponsiveContainer width="100%" height="80%">
                        <PieChart>
                          <Pie data={macroData} innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="value" stroke="none">
                            {macroData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="w-full lg:w-1/2 flex flex-col gap-4 mt-6 lg:mt-0 lg:pl-10">
                      {macroData.map((item, idx) => (
                        <div key={idx} className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                            <span className="text-sm font-medium text-foreground-muted">{item.name}</span>
                          </div>
                          <span className="text-sm font-bold text-foreground">{item.value}%</span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </AuthGuard>
  );
}