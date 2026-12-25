'use client';

import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Clock, Loader2 } from 'lucide-react';
import Sidebar from '@/components/Sidebar';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import AuthGuard from '@/components/AuthGuard';
import {
  getTemporaryConditions,
  getActiveTemporaryConditions,
  activateTemporaryCondition,
  deactivateTemporaryCondition,
  ActiveTemporaryCondition,
  TemporaryConditionItem,
  TemporaryPreviewResponse,
} from '@/services/api';

export default function TemporaryConditionsPage() {
  const [conditions, setConditions] = useState<TemporaryConditionItem[]>([]);
  const [activeConditions, setActiveConditions] = useState<ActiveTemporaryCondition[]>([]);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPreview, setShowPreview] = useState(false);
  const [preview, setPreview] = useState<TemporaryPreviewResponse['preview'] | null>(null);
  const [selectedConditionId, setSelectedConditionId] = useState<number | null>(null);

  const loadConditions = async () => {
    try {
      setLoading(true);
      setError(null);
      const [list, active] = await Promise.all([
        getTemporaryConditions(),
        getActiveTemporaryConditions(),
      ]);
      setConditions(Array.isArray(list) ? list : []);
      setActiveConditions(Array.isArray(active) ? active : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to load temporary conditions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([getTemporaryConditions(), getActiveTemporaryConditions()])
      .then(([list, activeRows]) => {
        if (!active) return;
        setConditions(Array.isArray(list) ? list : []);
        setActiveConditions(Array.isArray(activeRows) ? activeRows : []);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Failed to load temporary conditions');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleActivateClick = async (conditionId: number) => {
    try {
      setActivating(true);
      setError(null);
      const response = await activateTemporaryCondition({ condition_id: conditionId, confirmed: false });
      if (response.requires_confirmation && response.preview) {
        setPreview(response.preview);
        setSelectedConditionId(conditionId);
        setShowPreview(true);
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to preview temporary condition');
    } finally {
      setActivating(false);
    }
  };

  const handleConfirmActivation = async () => {
    if (!selectedConditionId) return;
    try {
      setActivating(true);
      setError(null);
      await activateTemporaryCondition({
        condition_id: selectedConditionId,
        duration_days: preview?.duration_days ?? 3,
        confirmed: true,
      });
      setShowPreview(false);
      setPreview(null);
      setSelectedConditionId(null);
      await loadConditions();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to activate temporary condition');
    } finally {
      setActivating(false);
    }
  };

  const handleDeactivate = async (id: number) => {
    try {
      setError(null);
      await deactivateTemporaryCondition(id);
      await loadConditions();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to deactivate temporary condition');
    }
  };

  const isConditionActive = (id: number) => activeConditions.some(ac => ac.condition_id === id);

  return (
    <AuthGuard>
      <div className="min-h-screen bg-background flex font-sans text-foreground">
        <Sidebar activePage="temporary-conditions" />

        <main className="flex-1 md:ml-55 pt-20 md:pt-8 p-6 lg:p-10">
          <div className="max-w-3xl mx-auto space-y-6">
            <div>
              <h1 className="text-2xl font-bold mb-1">Temporary Conditions</h1>
              <p className="text-sm text-foreground/60">
                Only temporary conditions with verified published dietary guidelines are enabled.
              </p>
            </div>

            {error && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">{error}</div>
            )}

            {loading ? (
              <div className="flex justify-center py-12"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : (
              <>
                {activeConditions.length > 0 && (
                  <Card className="border-border">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 text-base">
                        <Check className="w-4 h-4" /> Active
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {activeConditions.map(cond => (
                        <div key={cond.id} className="flex items-center justify-between p-4 rounded-lg border border-border">
                          <div>
                            <h3 className="font-semibold">{cond.conditions?.name}</h3>
                            <p className="text-xs text-foreground/60 flex items-center gap-1 mt-1">
                              <Clock className="w-3.5 h-3.5" />
                              Expires: {new Date(cond.expires_at).toLocaleDateString()}
                            </p>
                          </div>
                          <Button variant="outline" onClick={() => handleDeactivate(cond.id)}>
                            Remove
                          </Button>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {conditions.length === 0 ? (
                  <Card className="border-border">
                    <CardContent className="p-6 flex gap-3 items-start">
                      <AlertCircle className="w-5 h-5 text-foreground/50 shrink-0 mt-0.5" />
                      <div className="text-sm text-foreground/70">
                        <p className="font-medium text-foreground mb-1">No temporary conditions currently enabled</p>
                        <p>
                          Short-term illness modes (diarrhea, constipation, fever, cold/flu, food poisoning, dehydration)
                          are hidden until their rules are backed by published clinical guidelines.
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <div className="space-y-3">
                    {conditions.map(cond => (
                      <Card key={cond.condition_id} className="border-border">
                        <CardContent className="p-5 flex items-start justify-between gap-4">
                          <div>
                            <h3 className="font-semibold text-base">{cond.name}</h3>
                            <p className="text-sm text-foreground/60 mt-1">{cond.description}</p>
                          </div>
                          <Button
                            onClick={() => handleActivateClick(cond.condition_id)}
                            disabled={isConditionActive(cond.condition_id) || activating}
                          >
                            {isConditionActive(cond.condition_id) ? 'Active' : 'Activate'}
                          </Button>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </main>

        {preview && (
          <Dialog open={showPreview} onOpenChange={setShowPreview}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Confirm Temporary Adjustment</DialogTitle>
                <DialogDescription>{preview.message}</DialogDescription>
              </DialogHeader>
              <div className="text-sm space-y-2 py-2">
                <p>Duration: <strong>{preview.duration_days} days</strong></p>
                {preview.preferred_foods && <p>Preferred: {preview.preferred_foods}</p>}
                {preview.avoid_foods && <p>Avoid: {preview.avoid_foods}</p>}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setShowPreview(false)}>Cancel</Button>
                <Button onClick={handleConfirmActivation} disabled={activating}>
                  {activating ? 'Activating…' : 'Confirm'}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </AuthGuard>
  );
}
