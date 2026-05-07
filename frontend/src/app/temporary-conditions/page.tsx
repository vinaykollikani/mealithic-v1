"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, Check, Clock, Loader } from "lucide-react";
import Sidebar from "@/components/Sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import AuthGuard from "@/components/AuthGuard";
import { 
  getTemporaryConditions as listTempConditions, 
  activateTemporaryCondition, 
  getActiveTemporaryConditions, 
  deactivateTemporaryCondition,
} from "@/services/api";

interface Preview {
  condition_id: number;
  duration_days: number;
  rules_applied: any;
  preferred_foods: string;
  avoid_foods: string;
  message: string;
}

export default function TemporaryConditionsPage() {
  const [conditions, setConditions] = useState<any[]>([]);
  const [activeConditions, setActiveConditions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [selectedConditionId, setSelectedConditionId] = useState<number | null>(null);

  useEffect(() => {
    loadConditions();
  }, []);

  const loadConditions = async () => {
    try {
      setLoading(true);
      const listRes = await listTempConditions();
      setConditions(listRes.data || []);
      
      const activeRes = await getActiveTemporaryConditions();
      setActiveConditions(activeRes.data || []);
    } catch (err) {
      console.error("Failed to load conditions:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleActivateClick = async (conditionId: number) => {
    try {
      setActivating(true);
      // First call: get preview (confirmed: false)
      const response = await activateTemporaryCondition(conditionId, 7);
      
      if (response.data?.requires_confirmation) {
        setPreview(response.data.preview);
        setSelectedConditionId(conditionId);
        setShowPreview(true);
      }
    } catch (err) {
      console.error("Failed to get preview:", err);
    } finally {
      setActivating(false);
    }
  };

  const handleConfirmActivation = async () => {
    if (!selectedConditionId) return;
    
    try {
      setActivating(true);
      const response = await activateTemporaryCondition({
        condition_id: selectedConditionId,
        duration_days: preview?.duration_days ?? 7,
        confirmed: true,
      });
      
      if (response.data?.success) {
        setShowPreview(false);
        setPreview(null);
        setSelectedConditionId(null);
        await loadConditions();
      }
    } catch (err) {
      console.error("Failed to activate condition:", err);
    } finally {
      setActivating(false);
    }
  };

  const handleDeactivate = async (id: string) => {
    try {
      await deactivateTemporaryCondition(parseInt(id));
      await loadConditions();
    } catch (err) {
      console.error("Failed to deactivate:", err);
    }
  };

  const isConditionActive = (id: number) => 
    activeConditions.some(ac => ac.condition_id === id);

  if (loading) {
    return (
      <AuthGuard>
        <div className="min-h-screen bg-transparent flex">
          <Sidebar activePage="temporary-conditions" />
          <div className="flex-1 p-6 flex items-center justify-center">
            <Loader className="w-8 h-8 text-primary animate-spin" />
          </div>
        </div>
      </AuthGuard>
    );
  }

  return (
    <AuthGuard>
      <div className="min-h-screen bg-transparent flex font-sans text-foreground">
        <Sidebar activePage="temporary-conditions" />
        
        <main className="flex-1 md:ml-[220px] p-6 lg:p-10">
          <div className="max-w-4xl mx-auto">
            
            {/* Header */}
            <div className="mb-8">
              <h1 className="text-3xl font-bold font-poppins text-foreground mb-2">
                Recovery Mode
              </h1>
              <p className="text-foreground-muted">
                Temporarily adjust your meal plan for acute conditions
              </p>
            </div>

            {/* Active Conditions */}
            {activeConditions.length > 0 && (
              <Card className="mb-8 border-border bg-card">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-secondary">
                    <Check className="w-5 h-5" />
                    Active Recovery Modes
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  {activeConditions.map((cond) => (
                    <div key={cond.id} className="flex items-center justify-between p-4 bg-card rounded-lg border border-border">
                      <div>
                        <h3 className="font-semibold text-foreground">{cond.conditions?.name}</h3>
                        <p className="text-sm text-foreground-muted flex items-center gap-1 mt-1">
                          <Clock className="w-4 h-4" />
                          Expires: {new Date(cond.expires_at).toLocaleDateString()}
                        </p>
                      </div>
                      <Button
                        variant="outline"
                        className="border-red-200 text-red-600 hover:bg-card hover:text-red-700"
                        onClick={() => handleDeactivate(cond.id)}
                      >
                        Deactivate
                      </Button>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}

            {/* Available Conditions */}
            <div>
              <h2 className="text-xl font-semibold text-foreground mb-4">Available Recovery Modes</h2>
              <div className="space-y-3">
                {conditions.map((cond) => (
                  <Card key={cond.condition_id} className="border-border hover:shadow-md transition-shadow">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h3 className="font-semibold text-foreground text-lg">
                            {cond.name}
                          </h3>
                          <p className="text-sm text-foreground-muted mt-1">
                            {cond.description}
                          </p>
                          {cond.temporary_conditions?.[0]?.duration_days && (
                            <p className="text-sm text-foreground-muted mt-2 flex items-center gap-1">
                              <Clock className="w-4 h-4" />
                              Default duration: {cond.temporary_conditions[0].duration_days} days
                            </p>
                          )}
                        </div>
                        <Button
                          onClick={() => handleActivateClick(cond.condition_id)}
                          disabled={
                            isConditionActive(cond.condition_id) || 
                            activating
                          }
                          className="ml-4 bg-primary hover:bg-primary text-white"
                        >
                          {isConditionActive(cond.condition_id) ? "Active" : "Activate"}
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>

            {/* Info Box */}
            <Card className="mt-8 border-amber-200 bg-amber-50">
              <CardContent className="p-5 flex gap-4">
                <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="text-sm text-amber-900">
                  <p className="font-semibold mb-1">Important:</p>
                  <p>
                    Recovery modes temporarily override your permanent medical diet rules. 
                    Use only for acute conditions. Once expired, your normal meal plan will resume automatically.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>

        {/* Confirmation Dialog remains global or relative to main */}
        {preview && (
          <Dialog open={showPreview} onOpenChange={setShowPreview}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Confirm Recovery Mode Activation</DialogTitle>
                <DialogDescription>
                  Please review the dietary adjustments that will be applied
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4 py-4">
                {/* Warning */}
                <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-amber-900">
                    {preview.message}
                  </p>
                </div>

                {/* Duration */}
                <div className="p-3 bg-card border border-border rounded-lg">
                  <p className="text-sm font-semibold text-foreground mb-1">Duration</p>
                  <p className="text-sm text-foreground">
                    This recovery mode will last for <strong>{preview.duration_days} days</strong>
                  </p>
                </div>

                {/* Rules Applied */}
                {preview.rules_applied && Object.keys(preview.rules_applied).length > 0 && (
                  <div className="p-3 bg-transparent border border-border rounded-lg">
                    <p className="text-sm font-semibold text-foreground mb-2">Dietary Rules Applied</p>
                    <ul className="text-sm text-foreground-muted space-y-1">
                      {Object.entries(preview.rules_applied).map(([key, value]) => (
                        <li key={key} className="flex items-center gap-2">
                          <span className="text-primary">•</span>
                          <span>{key}: {String(value)}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Preferred Foods */}
                {preview.preferred_foods && (
                  <div className="p-3 bg-card border border-border rounded-lg">
                    <p className="text-sm font-semibold text-primary mb-2">Preferred Foods</p>
                    <p className="text-sm text-primary">
                      {preview.preferred_foods}
                    </p>
                  </div>
                )}

                {/* Foods to Avoid */}
                {preview.avoid_foods && (
                  <div className="p-3 bg-card border border-red-200 rounded-lg">
                    <p className="text-sm font-semibold text-red-900 mb-2">Foods to Avoid</p>
                    <p className="text-sm text-red-800">
                      {preview.avoid_foods}
                    </p>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button
                  variant="outline"
                  onClick={() => setShowPreview(false)}
                  disabled={activating}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleConfirmActivation}
                  disabled={activating}
                  className="bg-primary hover:bg-primary"
                >
                  {activating ? (
                    <>
                      <Loader className="w-4 h-4 mr-2 animate-spin" />
                      Activating...
                    </>
                  ) : (
                    "Confirm Activation"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>
    </AuthGuard>
  );
}
