'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Database,
  ShieldAlert,
  FileText,
  BarChart3,
  Search,
  Plus,
  Trash2,
  X,
  Loader2,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import AuthGuard from '@/components/AuthGuard';
import Sidebar from '@/components/Sidebar';
import {
  adminGetFoods,
  adminAddFood,
  adminDeleteFood,
  adminGetConditionRules,
  adminUpdateConditionRule,
  adminGetMealTemplates,
  adminAddMealTemplate,
  adminGetStats,
  AdminStatsResponse,
  ConditionRuleRecord,
  FoodRecord,
  MealTemplateRecord,
} from '@/services/api';

export default function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState<'foods' | 'conditions' | 'templates' | 'analytics'>('foods');
  const [foods, setFoods] = useState<FoodRecord[]>([]);
  const [conditions, setConditions] = useState<ConditionRuleRecord[]>([]);
  const [templates, setTemplates] = useState<MealTemplateRecord[]>([]);
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  // Add food modal state
  const [isAddFoodOpen, setIsAddFoodOpen] = useState(false);
  const [newFood, setNewFood] = useState({
    name: '',
    category: 'protein',
    diet_style: 'vegan',
    cuisine: 'global',
    calories: '',
    protein_g: '',
    carbs_g: '',
    fat_g: '',
    fiber_g: '',
    sugar_g: '',
    added_sugar_g: '',
    sodium_mg: '',
    potassium_mg: '',
    data_source: 'manual',
    source_license: '',
  });

  // Add template modal state
  const [isAddTplOpen, setIsAddTplOpen] = useState(false);
  const [newTpl, setNewTpl] = useState({
    meal_type: 'lunch',
    diet_style: 'vegan',
    cuisine: 'indian',
    protein_source: '',
    carb_source: '',
    vegetable: '',
    extra: '',
  });

  // Edit condition rule modal state
  const [editingRule, setEditingRule] = useState<ConditionRuleRecord | null>(null);
  const [editedMacros, setEditedMacros] = useState('');
  const [editedMicros, setEditedMicros] = useState('');
  const [editedQuote, setEditedQuote] = useState('');

  const loadFoods = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const rows = await adminGetFoods();
      setFoods(Array.isArray(rows) ? rows : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load foods');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadConditions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const rows = await adminGetConditionRules();
      setConditions(Array.isArray(rows) ? rows : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load condition rules');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadTemplates = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const rows = await adminGetMealTemplates();
      setTemplates(Array.isArray(rows) ? rows : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load meal templates');
    } finally {
      setLoading(false);
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await adminGetStats();
      setStats(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to load stats');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    const onError = (e: unknown) => {
      if (!active) return;
      setError(e instanceof Error ? e.message : `Failed to load ${activeTab}`);
    };
    const onDone = () => {
      if (active) setLoading(false);
    };

    if (activeTab === 'foods') {
      adminGetFoods()
        .then((res) => { if (active) { setError(null); setFoods(Array.isArray(res) ? res : []); } })
        .catch(onError)
        .finally(onDone);
    } else if (activeTab === 'conditions') {
      adminGetConditionRules()
        .then((res) => { if (active) { setError(null); setConditions(Array.isArray(res) ? res : []); } })
        .catch(onError)
        .finally(onDone);
    } else if (activeTab === 'templates') {
      adminGetMealTemplates()
        .then((res) => { if (active) { setError(null); setTemplates(Array.isArray(res) ? res : []); } })
        .catch(onError)
        .finally(onDone);
    } else {
      adminGetStats()
        .then((res) => { if (active) { setError(null); setStats(res); } })
        .catch(onError)
        .finally(onDone);
    }

    return () => {
      active = false;
    };
  }, [activeTab]);

  const handleAddFood = async () => {
    if (!newFood.name.trim()) {
      setError('Food name is required');
      return;
    }
    try {
      setSaving(true);
      setError(null);
      await adminAddFood({
        name: newFood.name.trim(),
        category: newFood.category,
        diet_style: newFood.diet_style,
        cuisine: newFood.cuisine,
        calories: Number(newFood.calories) || 0,
        protein_g: Number(newFood.protein_g) || 0,
        carbs_g: Number(newFood.carbs_g) || 0,
        fat_g: Number(newFood.fat_g) || 0,
        fiber_g: Number(newFood.fiber_g) || 0,
        sugar_g: Number(newFood.sugar_g) || 0,
        added_sugar_g: newFood.added_sugar_g === '' ? null : Number(newFood.added_sugar_g),
        sodium_mg: Number(newFood.sodium_mg) || 0,
        potassium_mg: newFood.potassium_mg === '' ? null : Number(newFood.potassium_mg),
        data_source: newFood.data_source || 'manual',
        source_license: newFood.source_license || undefined,
      });
      setIsAddFoodOpen(false);
      await loadFoods();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to add food');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteFood = async (id: number) => {
    if (!confirm('Delete this food item?')) return;
    try {
      setError(null);
      await adminDeleteFood(id);
      setFoods(prev => prev.filter(f => f.food_id !== id));
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to delete food');
    }
  };

  const handleAddTemplate = async () => {
    try {
      setSaving(true);
      setError(null);
      await adminAddMealTemplate(newTpl);
      setIsAddTplOpen(false);
      await loadTemplates();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to add meal template');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveRule = async () => {
    if (!editingRule) return;
    let macronutrient_targets: Record<string, unknown>;
    let micronutrient_constraints: Record<string, unknown>;
    try {
      macronutrient_targets = JSON.parse(editedMacros || '{}') as Record<string, unknown>;
      micronutrient_constraints = JSON.parse(editedMicros || '{}') as Record<string, unknown>;
    } catch {
      setError('Invalid JSON in macro/micro constraints');
      return;
    }

    try {
      setSaving(true);
      setError(null);
      await adminUpdateConditionRule(editingRule.id, {
        macronutrient_targets,
        micronutrient_constraints,
        source_quote: editedQuote,
      });
      setEditingRule(null);
      await loadConditions();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Failed to save condition rule');
    } finally {
      setSaving(false);
    }
  };

  const filteredFoods = foods.filter(
    f =>
      f.name?.toLowerCase().includes(search.toLowerCase()) ||
      f.category?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AuthGuard requireAdmin={true}>
      <div className="min-h-screen bg-background flex font-sans text-foreground">
        <Sidebar activePage="admin" />

        <main className="flex-1 md:ml-55 pt-20 md:pt-8 p-4 sm:p-6 lg:p-10 w-full min-h-screen">
          <div className="max-w-6xl mx-auto space-y-6">
            <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-foreground">Admin</h1>
                <p className="text-sm text-foreground/60">Manage foods, verified condition rules, templates, and platform metrics.</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'foods', label: 'Foods', icon: Database },
                    { id: 'conditions', label: 'Condition Rules', icon: ShieldAlert },
                    { id: 'templates', label: 'Templates', icon: FileText },
                    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
                  ] as const
                ).map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium border ${
                      activeTab === id
                        ? 'bg-primary text-primary-foreground border-primary'
                        : 'bg-card text-foreground border-border hover:bg-muted'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                    {label}
                  </button>
                ))}
              </div>
            </header>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm flex justify-between items-center">
                <span>{error}</span>
                <button type="button" onClick={() => setError(null)} aria-label="Dismiss error">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {activeTab === 'foods' && (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row justify-between gap-3">
                  <div className="relative max-w-sm w-full">
                    <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-foreground/40" />
                    <input
                      value={search}
                      onChange={e => setSearch(e.target.value)}
                      placeholder="Search foods…"
                      className="w-full pl-9 pr-4 py-2 bg-card border border-border rounded-lg text-sm"
                    />
                  </div>
                  <Button onClick={() => setIsAddFoodOpen(true)} className="gap-2">
                    <Plus className="w-4 h-4" /> Add Food
                  </Button>
                </div>

                {loading ? (
                  <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : (
                  <div className="bg-card rounded-xl border border-border overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border text-foreground/60">
                        <tr>
                          <th className="px-4 py-3">Name</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Diet</th>
                          <th className="px-4 py-3 text-right">kcal</th>
                          <th className="px-4 py-3 text-right">Na (mg)</th>
                          <th className="px-4 py-3 text-right">K (mg)</th>
                          <th className="px-4 py-3 text-right">Added Sugar (g)</th>
                          <th className="px-4 py-3">Source</th>
                          <th className="px-4 py-3 text-center">Delete</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {filteredFoods.length === 0 ? (
                          <tr><td colSpan={9} className="text-center py-10 text-foreground/50">No foods found.</td></tr>
                        ) : (
                          filteredFoods.map(food => (
                            <tr key={food.food_id}>
                              <td className="px-4 py-3 font-medium">{food.name}</td>
                              <td className="px-4 py-3">{food.category}</td>
                              <td className="px-4 py-3">{food.diet_style}</td>
                              <td className="px-4 py-3 text-right">{food.calories}</td>
                              <td className="px-4 py-3 text-right">{food.sodium_mg}</td>
                              <td className="px-4 py-3 text-right">{food.potassium_mg ?? 'unknown'}</td>
                              <td className="px-4 py-3 text-right">{food.added_sugar_g ?? 'unknown'}</td>
                              <td className="px-4 py-3 text-xs text-foreground/60">{food.fdc_id ? `FDC ${food.fdc_id}` : food.data_source}</td>
                              <td className="px-4 py-3 text-center">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteFood(food.food_id)}
                                  className="p-1.5 text-foreground/50 hover:text-red-600 rounded"
                                  aria-label={`Delete ${food.name}`}
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'conditions' && (
              <div className="bg-card rounded-xl border border-border overflow-x-auto">
                {loading ? (
                  <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-border text-foreground/60">
                      <tr>
                        <th className="px-4 py-3">Condition</th>
                        <th className="px-4 py-3">Category</th>
                        <th className="px-4 py-3">Verified</th>
                        <th className="px-4 py-3">Source</th>
                        <th className="px-4 py-3 text-center">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {conditions.length === 0 ? (
                        <tr><td colSpan={5} className="text-center py-10 text-foreground/50">No condition rules found.</td></tr>
                      ) : (
                        conditions.map(rule => (
                          <tr key={rule.id}>
                            <td className="px-4 py-3 font-medium">{rule.condition_name}</td>
                            <td className="px-4 py-3">{rule.category}</td>
                            <td className="px-4 py-3">{rule.is_verified ? 'Verified' : 'Unverified'}</td>
                            <td className="px-4 py-3 text-xs text-foreground/70 max-w-xs truncate">{rule.source_name || 'None'}</td>
                            <td className="px-4 py-3 text-center">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => {
                                  setEditingRule(rule);
                                  setEditedMacros(JSON.stringify(rule.macronutrient_targets || {}, null, 2));
                                  setEditedMicros(JSON.stringify(rule.micronutrient_constraints || {}, null, 2));
                                  setEditedQuote(rule.source_quote || '');
                                }}
                              >
                                Edit Rule
                              </Button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                )}
              </div>
            )}

            {activeTab === 'templates' && (
              <div className="space-y-4">
                <div className="flex justify-end">
                  <Button onClick={() => setIsAddTplOpen(true)} className="gap-2">
                    <Plus className="w-4 h-4" /> Add Template
                  </Button>
                </div>
                {loading ? (
                  <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
                ) : (
                  <div className="bg-card rounded-xl border border-border overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="border-b border-border text-foreground/60">
                        <tr>
                          <th className="px-4 py-3">Meal Type</th>
                          <th className="px-4 py-3">Diet</th>
                          <th className="px-4 py-3">Cuisine</th>
                          <th className="px-4 py-3">Components</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {templates.length === 0 ? (
                          <tr><td colSpan={4} className="text-center py-10 text-foreground/50">No templates found.</td></tr>
                        ) : (
                          templates.map(tpl => (
                            <tr key={tpl.template_id}>
                              <td className="px-4 py-3 font-medium">{tpl.meal_type}</td>
                              <td className="px-4 py-3">{tpl.diet_style}</td>
                              <td className="px-4 py-3">{tpl.cuisine}</td>
                              <td className="px-4 py-3 text-xs text-foreground/70">
                                {[tpl.protein_source, tpl.carb_source, tpl.vegetable, tpl.extra].filter(Boolean).join(' · ')}
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'analytics' && (
              loading ? (
                <div className="flex justify-center py-16"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
              ) : stats ? (
                <div className="space-y-6">
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                      { label: 'Total Users', value: stats.total_users },
                      { label: 'Meal Plans', value: stats.total_meal_plans },
                      { label: 'Total Foods', value: stats.total_foods },
                      { label: 'Meals Logged', value: stats.total_logs },
                    ].map(({ label, value }) => (
                      <Card key={label} className="border-border">
                        <CardContent className="p-5">
                          <p className="text-xs text-foreground/60 mb-1">{label}</p>
                          <p className="text-2xl font-bold">{value.toLocaleString()}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="text-base">Meal Plans Generated (Last 7 Days)</CardTitle>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats.chart_data || []}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="date" />
                          <YAxis allowDecimals={false} />
                          <Tooltip />
                          <Bar dataKey="meals" fill="#166534" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>
              ) : null
            )}
          </div>
        </main>

        {/* Add Food Dialog */}
        <Dialog open={isAddFoodOpen} onOpenChange={setIsAddFoodOpen}>
          <DialogContent className="sm:max-w-lg bg-card max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>Add Food Item (per 100g)</DialogTitle></DialogHeader>
            <div className="grid grid-cols-2 gap-3 py-2 text-sm">
              <input className="col-span-2 px-3 py-2 border border-border rounded-lg" placeholder="Name *" value={newFood.name} onChange={e => setNewFood(p => ({ ...p, name: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="Category" value={newFood.category} onChange={e => setNewFood(p => ({ ...p, category: e.target.value }))} />
              <select className="px-3 py-2 border border-border rounded-lg bg-card" value={newFood.diet_style} onChange={e => setNewFood(p => ({ ...p, diet_style: e.target.value }))}>
                <option value="vegan">vegan</option>
                <option value="veg">veg</option>
                <option value="non-veg">non-veg</option>
              </select>
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="Cuisine" value={newFood.cuisine} onChange={e => setNewFood(p => ({ ...p, cuisine: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Calories (kcal)" value={newFood.calories} onChange={e => setNewFood(p => ({ ...p, calories: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Protein (g)" value={newFood.protein_g} onChange={e => setNewFood(p => ({ ...p, protein_g: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Carbs (g)" value={newFood.carbs_g} onChange={e => setNewFood(p => ({ ...p, carbs_g: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Fat (g)" value={newFood.fat_g} onChange={e => setNewFood(p => ({ ...p, fat_g: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Fiber (g)" value={newFood.fiber_g} onChange={e => setNewFood(p => ({ ...p, fiber_g: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Total sugar (g)" value={newFood.sugar_g} onChange={e => setNewFood(p => ({ ...p, sugar_g: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Added sugar (g, blank=unknown)" value={newFood.added_sugar_g} onChange={e => setNewFood(p => ({ ...p, added_sugar_g: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Sodium (mg)" value={newFood.sodium_mg} onChange={e => setNewFood(p => ({ ...p, sodium_mg: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" type="number" placeholder="Potassium (mg, blank=unknown)" value={newFood.potassium_mg} onChange={e => setNewFood(p => ({ ...p, potassium_mg: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="Source" value={newFood.data_source} onChange={e => setNewFood(p => ({ ...p, data_source: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="License" value={newFood.source_license} onChange={e => setNewFood(p => ({ ...p, source_license: e.target.value }))} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddFoodOpen(false)}>Cancel</Button>
              <Button onClick={handleAddFood} disabled={saving}>{saving ? 'Saving…' : 'Add Food'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Add Template Dialog */}
        <Dialog open={isAddTplOpen} onOpenChange={setIsAddTplOpen}>
          <DialogContent className="sm:max-w-md bg-card">
            <DialogHeader><DialogTitle>Add Meal Template</DialogTitle></DialogHeader>
            <div className="grid gap-3 py-2 text-sm">
              <select className="px-3 py-2 border border-border rounded-lg bg-card" value={newTpl.meal_type} onChange={e => setNewTpl(p => ({ ...p, meal_type: e.target.value }))}>
                <option value="breakfast">breakfast</option>
                <option value="lunch">lunch</option>
                <option value="dinner">dinner</option>
                <option value="snack">snack</option>
              </select>
              <select className="px-3 py-2 border border-border rounded-lg bg-card" value={newTpl.diet_style} onChange={e => setNewTpl(p => ({ ...p, diet_style: e.target.value }))}>
                <option value="vegan">vegan</option>
                <option value="veg">veg</option>
                <option value="non-veg">non-veg</option>
              </select>
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="Cuisine" value={newTpl.cuisine} onChange={e => setNewTpl(p => ({ ...p, cuisine: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="Protein source" value={newTpl.protein_source} onChange={e => setNewTpl(p => ({ ...p, protein_source: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="Carb source" value={newTpl.carb_source} onChange={e => setNewTpl(p => ({ ...p, carb_source: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="Vegetable" value={newTpl.vegetable} onChange={e => setNewTpl(p => ({ ...p, vegetable: e.target.value }))} />
              <input className="px-3 py-2 border border-border rounded-lg" placeholder="Extra" value={newTpl.extra} onChange={e => setNewTpl(p => ({ ...p, extra: e.target.value }))} />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddTplOpen(false)}>Cancel</Button>
              <Button onClick={handleAddTemplate} disabled={saving}>{saving ? 'Saving…' : 'Add Template'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Condition Rule Dialog */}
        <Dialog open={!!editingRule} onOpenChange={open => { if (!open) setEditingRule(null); }}>
          <DialogContent className="sm:max-w-lg bg-card">
            <DialogHeader><DialogTitle>Edit Rule — {editingRule?.condition_name}</DialogTitle></DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <label className="block font-medium">Macronutrient Targets (JSON)</label>
              <textarea value={editedMacros} onChange={e => setEditedMacros(e.target.value)} className="w-full h-28 font-mono text-xs border border-border rounded-lg p-2" />
              <label className="block font-medium">Micronutrient Constraints (JSON)</label>
              <textarea value={editedMicros} onChange={e => setEditedMicros(e.target.value)} className="w-full h-28 font-mono text-xs border border-border rounded-lg p-2" />
              <label className="block font-medium">Source Passage</label>
              <textarea value={editedQuote} onChange={e => setEditedQuote(e.target.value)} className="w-full h-20 text-xs border border-border rounded-lg p-2" />
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingRule(null)}>Cancel</Button>
              <Button onClick={handleSaveRule} disabled={saving}>{saving ? 'Saving…' : 'Save Rule'}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </AuthGuard>
  );
}