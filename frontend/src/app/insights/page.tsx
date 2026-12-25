"use client";

// frontend/src/app/insights/page.tsx — UI REDESIGN (all logic unchanged)
// Wellness theme: chart containers fixed, summary macros row added.

import React, { useState, useEffect } from "react";
import { CheckCircle2, XCircle, TrendingUp, AlertTriangle, Stethoscope, Loader2 } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import {
  LineChart, Line, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ReferenceLine,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import AuthGuard from "@/components/AuthGuard";
import { getLoggedMeals, getNutritionExplanation, getWeeklyPlan } from "@/services/api";

// ─── Types (unchanged) ────────────────────────────────────────────────────────
interface DayMacros { day: string; calories: number; protein: number; carbs: number; fat: number; }
interface NutritionExplanationResponse {
  final_calorie_target?: number;
  active_conditions?: Array<{ name?: string; category?: string; severity?: string }>;
  macro_distribution?: {
    protein?: { grams?: number };
    carbohydrates?: { grams?: number };
    fat?: { grams?: number };
  };
}
interface WeeklyStatsRow { day: string; calories?: number; }
interface WeeklyPlanItem {
  day_number?: number;
  meals?: { name?: string; total_calories?: number; calories?: number; total_protein?: number; protein?: number; total_carbs?: number; carbs?: number; total_fat?: number; fat?: number; };
}
interface WeeklyPlanResponse { weekly_stats?: WeeklyStatsRow[]; meal_plan_items?: WeeklyPlanItem[]; }

// ─── Custom chart tooltip ─────────────────────────────────────────────────────
interface TooltipEntry { name?: string; color?: string; value?: number; }
function CustomTooltip({ active, payload, label }: { active?: boolean; payload?: TooltipEntry[]; label?: string }) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-white border border-gray-100 rounded-xl shadow-lg px-3 py-2 text-xs">
      <p className="font-semibold text-gray-700 mb-1">{label}</p>
      {payload.map((p) => (
        <p key={p.name} style={{ color: p.color }} className="font-medium">
          {p.name}: {Math.round(p.value ?? 0)}{p.name === "calories" ? " kcal" : "g"}
        </p>
      ))}
    </div>
  );
}

// ─── Summary stat card ────────────────────────────────────────────────────────
function StatCard({ label, value, unit, sub, color }: {
  label: string; value: number; unit: string; sub?: string; color: string;
}) {
  return (
    <div className={`bg-white rounded-2xl border border-gray-100 shadow-sm p-4 ${color}`}>
      <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 mb-1">{label}</p>
      <p className="text-2xl font-bold text-gray-800 leading-none">
        {Math.round(value)}<span className="text-sm font-semibold ml-1 text-gray-400">{unit}</span>
      </p>
      {sub && <p className="text-xs text-gray-400 mt-1">{sub}</p>}
    </div>
  );
}

// ─── Main page ────────────────────────────────────────────────────────────────
export default function InsightsPage() {
  // ── All state unchanged ───────────────────────────────────────────────────
  const [calorieTrendData, setCalorieTrendData] = useState<WeeklyStatsRow[]>([]);
  const [weeklyMacrosData, setWeeklyMacrosData] = useState<DayMacros[]>([]);
  const [macroData, setMacroData] = useState<Array<{ name: string; value: number; color: string }>>([]);
  const [calorieTarget, setCalorieTarget] = useState<number>(2000);
  const [conditions, setConditions] = useState<Array<{ name?: string; category?: string; severity?: string }>>([]);
  const [goalPercentage, setGoalPercentage] = useState<number>(0);
  const [avgMacros, setAvgMacros] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });
  const [loggedToday, setLoggedToday] = useState<{ count: number; calories: number; protein: number; carbs: number; fat: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadInsights() {
      try {
        setLoading(true);
        const [explanationRes, weeklyPlanRes, loggedRes] = await Promise.all([
          getNutritionExplanation(),
          getWeeklyPlan(),
          getLoggedMeals().catch(() => null),
        ]);

        const explanation = explanationRes as NutritionExplanationResponse;
        const weeklyPlan  = weeklyPlanRes as WeeklyPlanResponse;

        if (loggedRes && typeof loggedRes === 'object') {
          const lr = loggedRes as { logs?: unknown[]; totals?: { calories?: number; protein?: number; carbs?: number; fat?: number } };
          setLoggedToday({
            count: Array.isArray(lr.logs) ? lr.logs.length : 0,
            calories: Number(lr.totals?.calories || 0),
            protein: Number(lr.totals?.protein || 0),
            carbs: Number(lr.totals?.carbs || 0),
            fat: Number(lr.totals?.fat || 0),
          });
        }

        const target = explanation?.final_calorie_target || 2000;
        setCalorieTarget(target);
        setConditions(explanation?.active_conditions || []);

        const dayNames = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
        if (weeklyPlan?.weekly_stats && Array.isArray(weeklyPlan.weekly_stats)) {
          const trend = weeklyPlan.weekly_stats.map(s => ({ day: s.day, calories: s.calories || 0 }));
          setCalorieTrendData(trend);

          const macrosByDay: Record<string, DayMacros> = {};
          (weeklyPlan.meal_plan_items || []).forEach(item => {
            const dayNum  = item.day_number || 1;
            const dayName = dayNames[(dayNum - 1) % 7] || 'Mon';
            if (!macrosByDay[dayName]) macrosByDay[dayName] = { day: dayName, calories: 0, protein: 0, carbs: 0, fat: 0 };
            const meal = item.meals || {};
            macrosByDay[dayName].calories += meal.total_calories || meal.calories || 0;
            macrosByDay[dayName].protein  += meal.total_protein  || meal.protein  || 0;
            macrosByDay[dayName].carbs    += meal.total_carbs    || meal.carbs    || 0;
            macrosByDay[dayName].fat      += meal.total_fat      || meal.fat      || 0;
          });

          const orderedMacros = dayNames.filter(d => macrosByDay[d]).map(d => ({
            ...macrosByDay[d],
            protein: Math.round(macrosByDay[d].protein),
            carbs:   Math.round(macrosByDay[d].carbs),
            fat:     Math.round(macrosByDay[d].fat),
          }));
          setWeeklyMacrosData(orderedMacros);

          if (orderedMacros.length > 0) {
            const n   = orderedMacros.length;
            const sum = orderedMacros.reduce(
              (acc, d) => ({ calories: acc.calories + d.calories, protein: acc.protein + d.protein, carbs: acc.carbs + d.carbs, fat: acc.fat + d.fat }),
              { calories: 0, protein: 0, carbs: 0, fat: 0 }
            );
            setAvgMacros({ calories: sum.calories / n, protein: sum.protein / n, carbs: sum.carbs / n, fat: sum.fat / n });

            // Compute macro distribution by calorie share (4/4/9 kcal per gram), not raw grams
            const protKcal = (sum.protein / n) * 4;
            const carbKcal = (sum.carbs   / n) * 4;
            const fatKcal  = (sum.fat     / n) * 9;
            const totalMacroKcal = protKcal + carbKcal + fatKcal;
            if (totalMacroKcal > 0) {
              setMacroData([
                { name: 'Protein', value: Math.round((protKcal / totalMacroKcal) * 100), color: '#3B82F6' },
                { name: 'Carbs',   value: Math.round((carbKcal / totalMacroKcal) * 100), color: '#10b981' },
                { name: 'Fat',     value: Math.round((fatKcal  / totalMacroKcal) * 100), color: '#F97316' },
              ]);
            }

            const daysOnTrack = trend.filter(d => d.calories > 0 && Math.abs(d.calories - target) / target <= 0.10).length;
            const daysWithData = trend.filter(d => d.calories > 0).length;
            setGoalPercentage(daysWithData > 0 ? Math.round((daysOnTrack / daysWithData) * 100) : 0);
          }
        }
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Failed to load insights');
      } finally {
        setLoading(false);
      }
    }
    loadInsights();
  }, []);

  // ── Loading state ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-gray-50 flex font-sans">
          <Sidebar activePage="insights" />
          <main className="flex-1 md:ml-[220px] flex items-center justify-center">
            <div className="flex flex-col items-center gap-3">
              <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
              <p className="text-gray-400 font-medium text-sm">Loading your insights…</p>
            </div>
          </main>
        </div>
      </AuthGuard>
    );
  }

  if (error) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-gray-50 flex font-sans">
          <Sidebar activePage="insights" />
          <main className="flex-1 md:ml-[220px] flex items-center justify-center">
            <div className="text-center bg-white rounded-2xl border border-gray-100 shadow-sm p-8 max-w-sm">
              <p className="text-red-500 font-semibold text-sm mb-1">{error}</p>
              <p className="text-gray-400 text-xs">Generate a meal plan first to see insights.</p>
            </div>
          </main>
        </div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-gray-50 flex font-sans">
        <Sidebar activePage="insights" />

        <main className="flex-1 md:ml-[220px] p-4 sm:p-6 lg:p-10 w-full">
          <div className="max-w-5xl mx-auto space-y-6">

            {/* ── Header ──────────────────────────────────────────────────── */}
            <header className="bg-white rounded-2xl border border-gray-100 shadow-sm px-5 py-4">
              <h1 className="text-xl font-bold text-gray-800">Nutrition Insights</h1>
              <p className="text-xs text-gray-400 mt-0.5">Analytics based on your current meal plan.</p>

              {/* Condition badges */}
              {conditions.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-3 pt-3 border-t border-gray-50">
                  {conditions.map(c => (
                    <span key={c.name}
                      className="flex items-center gap-1.5 px-3 py-1 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-full text-xs font-semibold">
                      <Stethoscope className="w-3 h-3" />{c.name}
                    </span>
                  ))}
                </div>
              )}
            </header>

            {/* ── Summary macro row ───────────────────────────────────────── */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Avg Calories" value={avgMacros.calories} unit="kcal" sub={`Target: ${calorieTarget}`} color="border-l-4 border-l-emerald-400" />
              <StatCard label="Avg Protein"  value={avgMacros.protein}  unit="g"    sub="Daily average"              color="border-l-4 border-l-blue-400"    />
              <StatCard label="Avg Carbs"    value={avgMacros.carbs}    unit="g"    sub="Daily average"              color="border-l-4 border-l-amber-400"   />
              <StatCard label="Avg Fat"      value={avgMacros.fat}      unit="g"    sub="Daily average"              color="border-l-4 border-l-orange-400"  />
            </div>

            {loggedToday && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-semibold text-gray-800">Logged Today</p>
                  <p className="text-gray-400">{loggedToday.count} meal{loggedToday.count === 1 ? '' : 's'} logged</p>
                </div>
                <div className="flex flex-wrap gap-4 font-semibold text-gray-700">
                  <span>{Math.round(loggedToday.calories)} kcal</span>
                  <span>P {Math.round(loggedToday.protein)}g</span>
                  <span>C {Math.round(loggedToday.carbs)}g</span>
                  <span>F {Math.round(loggedToday.fat)}g</span>
                </div>
              </div>
            )}

            {/* ── Goal + Calorie trend row ─────────────────────────────────── */}
            <div className="grid lg:grid-cols-3 gap-5">

              {/* Goal ring */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5 flex flex-col items-center justify-center">
                <h2 className="font-semibold text-gray-800 text-sm mb-4 self-start">Weekly Goal</h2>
                <div className="relative w-36 h-36">
                  <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#f1f5f9" strokeWidth="10" />
                    <circle cx="50" cy="50" r="40" fill="transparent" stroke="#10b981"
                      strokeWidth="10" strokeLinecap="round"
                      strokeDasharray="251.2"
                      strokeDashoffset={251.2 - (251.2 * goalPercentage) / 100}
                      className="transition-all duration-1000" />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-3xl font-bold text-gray-800">{goalPercentage}%</span>
                    <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide">On Target</span>
                  </div>
                </div>
                <p className="text-xs text-gray-400 text-center mt-4 leading-relaxed max-w-[160px]">
                  {goalPercentage >= 70
                    ? "Great work! You are meeting your targets."
                    : "Keep logging meals to improve tracking."}
                </p>
              </div>

              {/* Calorie trend */}
              <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h2 className="font-semibold text-gray-800 text-sm mb-4">
                  Calorie Trend <span className="text-gray-400 font-normal text-xs">· this week&apos;s plan</span>
                </h2>
                <div className="h-[220px]">
                  {calorieTrendData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-gray-300 text-sm">
                      No data yet — generate a plan to see your calorie trend.
                    </div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={calorieTrendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} dy={8} />
                        <YAxis domain={[0, Math.max(calorieTarget * 1.3, 500)]} axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} dx={-8} />
                        <Tooltip content={<CustomTooltip />} />
                        <ReferenceLine y={calorieTarget} stroke="#10b981" strokeDasharray="4 4"
                          label={{ position: 'insideTopRight', value: `${calorieTarget} kcal`, fill: '#10b981', fontSize: 10 }} />
                        <Line type="monotone" dataKey="calories" stroke="#10b981" strokeWidth={2.5}
                          dot={{ r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff' }}
                          activeDot={{ r: 6 }} />
                      </LineChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>
            </div>

            {/* ── Macro charts row ─────────────────────────────────────────── */}
            <div className="grid lg:grid-cols-2 gap-5">

              {/* Weekly macro bar chart */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h2 className="font-semibold text-gray-800 text-sm mb-4">Weekly Macro Volume</h2>
                <div className="h-[240px]">
                  {weeklyMacrosData.length === 0 ? (
                    <div className="h-full flex items-center justify-center text-gray-300 text-sm">No data yet.</div>
                  ) : (
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={weeklyMacrosData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                        <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} dy={8} />
                        <YAxis axisLine={false} tickLine={false} tick={{ fill: '#9ca3af', fontSize: 11 }} dx={-8} />
                        <Tooltip content={<CustomTooltip />} />
                        <Legend iconType="circle" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                        <Bar dataKey="protein" name="protein" fill="#3B82F6" radius={[3,3,0,0]} maxBarSize={14} />
                        <Bar dataKey="carbs"   name="carbs"   fill="#10b981" radius={[3,3,0,0]} maxBarSize={14} />
                        <Bar dataKey="fat"     name="fat"     fill="#F97316" radius={[3,3,0,0]} maxBarSize={14} />
                      </BarChart>
                    </ResponsiveContainer>
                  )}
                </div>
              </div>

              {/* Macro distribution donut */}
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <h2 className="font-semibold text-gray-800 text-sm mb-4">Macro Distribution</h2>
                <div className="h-[240px] flex items-center">
                  {macroData.length === 0 ? (
                    <div className="w-full text-center text-gray-300 text-sm">No data yet.</div>
                  ) : (
                    <div className="flex w-full items-center gap-6">
                      {/* Donut */}
                      <div className="w-[140px] h-[140px] shrink-0">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie data={macroData} innerRadius={45} outerRadius={65}
                              paddingAngle={4} dataKey="value" stroke="none">
                              {macroData.map((entry, i) => (
                                <Cell key={i} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip
                              formatter={(val) => [`${val ?? 0}%`]}
                              contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,.08)', fontSize: '12px' }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>

                      {/* Legend */}
                      <div className="flex flex-col gap-4 flex-1">
                        {macroData.map((item, i) => (
                          <div key={i}>
                            <div className="flex items-center justify-between mb-1">
                              <div className="flex items-center gap-2">
                                <span className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                <span className="text-xs font-semibold text-gray-600">{item.name}</span>
                              </div>
                              <span className="text-xs font-bold text-gray-800">{item.value}%</span>
                            </div>
                            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div className="h-full rounded-full" style={{ width: `${item.value}%`, backgroundColor: item.color }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

          </div>
        </main>
      </div>
    </AuthGuard>
  );
}