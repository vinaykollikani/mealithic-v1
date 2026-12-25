// frontend/src/components/InsightsDashboard.tsx
'use client';

import React from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, Legend, ResponsiveContainer,
} from 'recharts';

// ─── Types ────────────────────────────────────────────────────────────────────

interface NutrientCompliance {
  compliance_rate: number;
  days_compliant:  number;
  total_days:      number;
}

interface ConditionExplanation {
  name:               string;
  explanation:        string;
  key_dietary_focus:  string[];
}

interface Insights {
  compliance_score: {
    overall:      number;
    by_nutrient:  Record<string, NutrientCompliance>;
  };
  condition_explanations: ConditionExplanation[];
  trend_data?:            Array<{ date: string; calories: number; target: number }>;
  alerts?:                string[];
}

interface Props {
  insights: Insights;
}

// ─── Component ────────────────────────────────────────────────────────────────

export function InsightsDashboard({ insights }: Props) {
  if (!insights) return null;

  const { compliance_score, condition_explanations, trend_data = [], alerts = [] } = insights;

  return (
    <div className="space-y-6">
      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="space-y-2">
          {alerts.map((alert, i) => (
            <div key={i} className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-900 text-sm">
              <span className="font-semibold">Notice:</span> {alert}
            </div>
          ))}
        </div>
      )}

      {/* Compliance Score */}
      {compliance_score && (
        <Card>
          <CardHeader>
            <CardTitle>Nutrition Compliance Score</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-4xl font-bold text-center mb-4 text-primary">
              {(compliance_score.overall ?? 0).toFixed(0)}%
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(compliance_score.by_nutrient ?? {}).map(([nutrient, data]) => (
                <div key={nutrient} className="text-center p-3 bg-muted rounded-lg">
                  <div className="text-2xl font-semibold text-primary">
                    {(data.compliance_rate ?? 0).toFixed(0)}%
                  </div>
                  <div className="text-sm text-muted-foreground capitalize mt-1">{nutrient}</div>
                  <div className="text-xs text-muted-foreground">
                    {data.days_compliant}/{data.total_days} days
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Calorie Trend */}
      {trend_data.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>7-Day Calorie Trend</CardTitle>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={trend_data}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis />
                <Tooltip />
                <Legend />
                <Line type="monotone" dataKey="calories" stroke="#0d9488" strokeWidth={2} dot={false} />
                <Line type="monotone" dataKey="target"   stroke="#94a3b8" strokeWidth={1} strokeDasharray="4 4" dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Condition Explanations */}
      {condition_explanations?.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Your Health Conditions & Dietary Focus</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {condition_explanations.map((condition) => (
              <div key={condition.name} className="border-l-4 border-primary pl-4">
                <h3 className="font-semibold text-lg text-foreground">{condition.name}</h3>
                <p className="text-sm text-muted-foreground mb-2">{condition.explanation}</p>
                <div className="bg-primary/5 p-3 rounded">
                  <div className="font-medium text-sm mb-1 text-primary">Key Dietary Focus:</div>
                  <ul className="list-disc list-inside text-sm space-y-1">
                    {(condition.key_dietary_focus ?? []).map((focus, idx) => (
                      <li key={idx} className="text-foreground">{focus}</li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}