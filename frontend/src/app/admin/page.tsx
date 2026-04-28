// frontend/src/app/admin/page.tsx
"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Database, ShieldAlert, FileText, Users, BarChart3,
  Search, Plus, Filter, Edit2, Trash2, X, Activity, Loader2,
} from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import AuthGuard from "@/components/AuthGuard";
import {
  adminGetFoods, adminAddFood, adminUpdateFood, adminDeleteFood,
  adminGetConditionRules, adminUpdateConditionRule, adminGetStats,
} from "@/services/api";

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab]         = useState("foods");
  const [foods,     setFoods]             = useState<any[]>([]);
  const [conditions, setConditions]       = useState<any[]>([]);
  const [stats,     setStats]             = useState<any>(null);
  const [chartData, setChartData]         = useState<any[]>([]);
  const [loading,   setLoading]           = useState(false);
  const [error,     setError]             = useState<string | null>(null);
  const [search,    setSearch]            = useState("");

  // Add food modal state
  const [isAddFoodOpen, setIsAddFoodOpen] = useState(false);
  const [newFood, setNewFood]             = useState({ name: "", category: "", diet_style: "", calories: "", protein_g: "", carbs_g: "", fat_g: "" });

  // Edit condition modal state
  const [editingCondition, setEditingCondition] = useState<any>(null);
  const [editedRules,      setEditedRules]      = useState("");

  const loadFoods = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminGetFoods();
      setFoods(res.data);
    } catch (e: any) {
      setError(e?.response?.data?.error || "Failed to load foods");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadConditions = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminGetConditionRules();
      setConditions(res.data);
    } catch (e: any) {
      setError(e?.response?.data?.error || "Failed to load conditions");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminGetStats();
      setStats(res.data);
      setChartData(res.data.chart_data || []);
    } catch (e: any) {
      setError(e?.response?.data?.error || "Failed to load stats");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "foods")      loadFoods();
    if (activeTab === "conditions") loadConditions();
    if (activeTab === "analytics")  loadStats();
  }, [activeTab]);

  const handleAddFood = async () => {
    try {
      await adminAddFood({
        ...newFood,
        calories:   parseFloat(newFood.calories)   || 0,
        protein_g:  parseFloat(newFood.protein_g)  || 0,
        carbs_g:    parseFloat(newFood.carbs_g)    || 0,
        fat_g:      parseFloat(newFood.fat_g)      || 0,
      });
      setIsAddFoodOpen(false);
      setNewFood({ name: "", category: "", diet_style: "", calories: "", protein_g: "", carbs_g: "", fat_g: "" });
      loadFoods();
    } catch (e: any) {
      setError(e?.response?.data?.error || "Failed to add food");
    }
  };

  const handleDeleteFood = async (id: number) => {
    if (!confirm("Delete this food item?")) return;
    try {
      await adminDeleteFood(id);
      setFoods(foods.filter(f => f.food_id !== id));
    } catch (e: any) {
      setError(e?.response?.data?.error || "Failed to delete food");
    }
  };

  const handleSaveCondition = async () => {
    if (!editingCondition) return;
    try {
      let parsed;
      try { parsed = JSON.parse(editedRules); }
      catch { setError("Invalid JSON format"); return; }
      await adminUpdateConditionRule(editingCondition.rule_id, { rules_json: parsed });
      setEditingCondition(null);
      loadConditions();
    } catch (e: any) {
      setError(e?.response?.data?.error || "Failed to save condition rule");
    }
  };

  const filteredFoods = foods.filter(f =>
    f.name?.toLowerCase().includes(search.toLowerCase()) ||
    f.category?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    // FIX m-03: requireAdmin=true — non-admin users are redirected to /dashboard
    <AuthGuard requireAdmin={true}>
      <div className="min-h-screen bg-primary flex font-sans text-foreground">

        {/* Dark Sidebar */}
        <aside className="w-[240px] bg-card border-r border-primary hidden md:flex flex-col fixed h-full z-10 text-muted-foreground">
          <div className="p-6 flex items-center gap-3 border-b border-primary">
            <div className="bg-secondary/20 p-2 rounded-lg border border-primary/30">
              <Activity className="w-6 h-6 text-secondary" />
            </div>
            <span className="font-bold text-xl font-poppins text-white tracking-tight">
              Mealithic <span className="text-sm font-normal text-foreground-muted ml-1">Admin</span>
            </span>
          </div>
          <nav className="flex-1 px-4 py-6 space-y-1">
            {[
              { id: "foods",      label: "Food Database",   icon: Database },
              { id: "conditions", label: "Condition Rules",  icon: ShieldAlert },
              { id: "templates",  label: "Meal Templates",   icon: FileText },
              { id: "analytics",  label: "Analytics",        icon: BarChart3 },
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id)}
                className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg font-medium transition-colors ${
                  activeTab === id ? "bg-secondary text-white" : "hover:bg-card hover:text-white"
                }`}
              >
                <Icon className="w-5 h-5" /> {label}
              </button>
            ))}
          </nav>
        </aside>

        <main className="flex-1 md:ml-[240px] p-6 lg:p-10 w-full bg-card min-h-screen">
          {error && (
            <div className="mb-4 p-3 bg-card border border-red-200 rounded-lg text-red-700 text-sm flex justify-between items-center">
              {error}
              <button onClick={() => setError(null)}><X className="w-4 h-4" /></button>
            </div>
          )}

          {/* FOOD DATABASE */}
          {activeTab === "foods" && (
            <div>
              <header className="flex justify-between items-center mb-8">
                <div>
                  <h1 className="text-3xl font-bold font-poppins text-foreground">Food Database</h1>
                  <p className="text-foreground-muted mt-1">Manage ingredient macro data.</p>
                </div>
                <Button onClick={() => setIsAddFoodOpen(true)} className="bg-secondary hover:bg-primary text-white gap-2">
                  <Plus className="w-4 h-4" /> Add Food
                </Button>
              </header>
              <div className="mb-4">
                <div className="relative max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-foreground-muted" />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search foods..."
                    className="w-full pl-9 pr-4 py-2 bg-card border border-border rounded-lg text-sm focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-secondary animate-spin" /></div>
              ) : (
                <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-transparent text-foreground-muted border-b border-border font-medium">
                        <tr>
                          <th className="px-6 py-3">Name</th>
                          <th className="px-6 py-3">Category</th>
                          <th className="px-6 py-3">Diet</th>
                          <th className="px-6 py-3 text-right">Cal</th>
                          <th className="px-6 py-3 text-right">P (g)</th>
                          <th className="px-6 py-3 text-right">C (g)</th>
                          <th className="px-6 py-3 text-right">F (g)</th>
                          <th className="px-6 py-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {filteredFoods.length === 0 ? (
                          <tr><td colSpan={8} className="text-center py-10 text-foreground-muted">No foods found.</td></tr>
                        ) : (
                          filteredFoods.map((food) => (
                            <tr key={food.food_id} className="hover:bg-transparent/50 transition-colors">
                              <td className="px-6 py-4 font-semibold text-foreground">{food.name}</td>
                              <td className="px-6 py-4"><span className="px-2.5 py-1 rounded bg-muted text-foreground-muted text-xs font-medium">{food.category}</span></td>
                              <td className="px-6 py-4"><span className="px-2.5 py-1 rounded bg-muted text-foreground-muted text-xs font-medium">{food.diet_style}</span></td>
                              <td className="px-6 py-4 text-right font-medium">{food.calories}</td>
                              <td className="px-6 py-4 text-right text-primary font-medium">{food.protein_g}</td>
                              <td className="px-6 py-4 text-right text-secondary font-medium">{food.carbs_g}</td>
                              <td className="px-6 py-4 text-right text-secondary font-medium">{food.fat_g}</td>
                              <td className="px-6 py-4">
                                <div className="flex justify-center gap-2">
                                  <button onClick={() => handleDeleteFood(food.food_id)} className="p-1.5 text-foreground-muted hover:text-red-600 hover:bg-card rounded transition-colors">
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* CONDITION RULES */}
          {activeTab === "conditions" && (
            <div>
              <header className="mb-8">
                <h1 className="text-3xl font-bold font-poppins text-foreground">Condition Rules</h1>
                <p className="text-foreground-muted mt-1">Edit JSON constraint rules per condition severity.</p>
              </header>
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-secondary animate-spin" /></div>
              ) : (
                <div className="bg-card rounded-xl border border-border overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-transparent text-foreground-muted border-b border-border font-medium">
                        <tr>
                          <th className="px-6 py-3">Condition</th>
                          <th className="px-6 py-3">Category</th>
                          <th className="px-6 py-3">Severity</th>
                          <th className="px-6 py-3">Rules (JSON)</th>
                          <th className="px-6 py-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {conditions.map((cond) => (
                          <tr key={cond.rule_id} className="hover:bg-transparent/50 transition-colors">
                            <td className="px-6 py-4 font-semibold text-foreground">{cond.conditions?.name}</td>
                            <td className="px-6 py-4"><span className="px-2.5 py-1 rounded bg-muted text-foreground-muted text-xs font-medium">{cond.conditions?.category}</span></td>
                            <td className="px-6 py-4"><span className={`px-2.5 py-1 rounded text-xs font-bold ${cond.severity === 'severe' ? 'bg-red-100 text-red-700' : 'bg-amber-100 text-amber-700'}`}>{cond.severity}</span></td>
                            <td className="px-6 py-4 font-mono text-xs text-foreground-muted overflow-hidden text-ellipsis max-w-md">{JSON.stringify(cond.rules_json)}</td>
                            <td className="px-6 py-4 text-center">
                              <Button
                                variant="outline" size="sm"
                                onClick={() => { setEditingCondition(cond); setEditedRules(JSON.stringify(cond.rules_json, null, 2)); }}
                                className="h-8"
                              >
                                Edit Rules
                              </Button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ANALYTICS */}
          {activeTab === "analytics" && (
            <div>
              <header className="mb-8">
                <h1 className="text-3xl font-bold font-poppins text-foreground">Platform Analytics</h1>
                <p className="text-foreground-muted mt-1">Real-time generation metrics and user volume.</p>
              </header>
              {loading ? (
                <div className="flex justify-center py-20"><Loader2 className="w-8 h-8 text-secondary animate-spin" /></div>
              ) : stats ? (
                <>
                  <div className="grid md:grid-cols-4 gap-6 mb-8">
                    {[
                      { label: "Total Users",      value: stats.total_users      },
                      { label: "Meal Plans",        value: stats.total_meal_plans },
                      { label: "Total Foods",       value: stats.total_foods      },
                      { label: "Meals Logged",      value: stats.total_logs       },
                    ].map(({ label, value }) => (
                      <Card key={label} className="border-border shadow-sm">
                        <CardContent className="p-6">
                          <p className="text-sm font-medium text-foreground-muted mb-2">{label}</p>
                          <p className="text-3xl font-bold text-foreground">{value?.toLocaleString() || 0}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Card className="border-border shadow-sm">
                    <CardHeader>
                      <CardTitle className="text-lg font-poppins text-foreground">Meal Plans Generated (Last 7 Days)</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[350px] p-0 sm:p-6 sm:pt-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={chartData} margin={{ top: 20, right: 30, left: -20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E2E8F0" />
                          <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{ fill: '#64748B' }} dy={10} />
                          <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748B' }} dx={-10} />
                          <Tooltip cursor={{ fill: '#F1F5F9' }} contentStyle={{ borderRadius: '8px', border: '1px solid #E2E8F0' }} />
                          <Bar dataKey="meals" fill="#22C55E" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </>
              ) : null}
            </div>
          )}
        </main>

        {/* Add Food Dialog */}
        <Dialog open={isAddFoodOpen} onOpenChange={setIsAddFoodOpen}>
          <DialogContent className="sm:max-w-md bg-card">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold font-poppins text-foreground">Add New Food Item</DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {[
                { label: "Name",      key: "name",       type: "text",   placeholder: "e.g. Avocado" },
                { label: "Category",  key: "category",   type: "text",   placeholder: "e.g. fat" },
                { label: "Diet Style",key: "diet_style", type: "text",   placeholder: "vegan / vegetarian / nonveg" },
                { label: "Calories",  key: "calories",   type: "number", placeholder: "kcal" },
                { label: "Protein (g)",key:"protein_g",  type: "number", placeholder: "g" },
                { label: "Carbs (g)", key: "carbs_g",    type: "number", placeholder: "g" },
                { label: "Fat (g)",   key: "fat_g",      type: "number", placeholder: "g" },
              ].map(({ label, key, type, placeholder }) => (
                <div key={key} className="grid grid-cols-4 items-center gap-4">
                  <label className="text-right text-sm font-medium text-foreground-muted">{label}</label>
                  <input
                    type={type}
                    placeholder={placeholder}
                    value={(newFood as any)[key]}
                    onChange={e => setNewFood(prev => ({ ...prev, [key]: e.target.value }))}
                    className="col-span-3 flex h-10 w-full rounded-md border border-border bg-transparent px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                </div>
              ))}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddFoodOpen(false)}>Cancel</Button>
              <Button onClick={handleAddFood} className="bg-secondary hover:bg-primary text-white">Add Food</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Condition Dialog */}
        <Dialog open={!!editingCondition} onOpenChange={(open) => { if (!open) setEditingCondition(null); }}>
          <DialogContent className="sm:max-w-lg bg-card">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold font-poppins text-foreground">
                Edit Rule — {editingCondition?.conditions?.name} ({editingCondition?.severity})
              </DialogTitle>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-foreground-muted mb-2">Edit the JSON rules object below:</p>
              <textarea
                value={editedRules}
                onChange={e => setEditedRules(e.target.value)}
                className="w-full h-48 font-mono text-sm border border-border rounded-lg p-3 focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
              />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingCondition(null)}>Cancel</Button>
              <Button onClick={handleSaveCondition} className="bg-secondary hover:bg-primary text-white">Save Rules</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

      </div>
    </AuthGuard>
  );
}