'use client';

import React from 'react';
import { useDebugMealContext } from '@/hooks/useDebugMealContext';

const CONDITION_EXPLANATIONS: Record<string, string[]> = {
  has_type_2_diabetes: [
    "Avoid high sugar foods",
    "Limit high carbohydrate intake",
    "Prefer high fiber foods",
    "Maintain stable blood glucose levels"
  ],
  has_hypertension: [
    "Reduce sodium intake",
    "Avoid processed foods",
    "Prefer potassium-rich foods",
    "Control blood pressure spikes"
  ],
  has_pcos: [
    "Prioritize low GI carbs",
    "Increase anti-inflammatory foods",
    "Avoid highly processed sugars"
  ],
  has_thyroid_issues: [
    "Limit refined carbohydrates",
    "Focus on nutrient-dense foods",
    "Include high-quality proteins"
  ],
  has_gerd: [
    "Avoid acidic and spicy foods",
    "Limit caffeine and fatty foods",
    "Focus on easily digestible meals"
  ]
};

function getExplanation(key: string, name: string): string[] {
  if (CONDITION_EXPLANATIONS[key]) return CONDITION_EXPLANATIONS[key];
  return [`Follow general dietary guidelines for ${name}`];
}

export default function ConditionsDebugPage() {
  const { context, loading, error, refresh } = useDebugMealContext();

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 p-8 flex items-center justify-center">
        <p className="text-gray-500 animate-pulse text-lg">Loading condition data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 p-8">
        <div className="max-w-4xl mx-auto bg-red-50 border border-red-200 text-red-700 p-6 rounded-xl">
          <h2 className="text-xl font-bold mb-2">Error Loading Data</h2>
          <p>{error}</p>
          <button 
            onClick={refresh}
            className="mt-4 px-4 py-2 bg-red-100 hover:bg-red-200 rounded-md font-medium"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (!context) {
    return null;
  }

  // Validation Warnings
  const validationWarnings: string[] = [];
  if (!context.conditions || context.conditions.length === 0) {
    validationWarnings.push("No health conditions found for this user.");
  }
  if (!context.constraints || Object.keys(context.constraints).length === 0) {
    validationWarnings.push("Constraints object is empty or missing.");
  } else {
    // Check specific constraints
    if (context.constraints.sodium_max_mg === null || context.constraints.sodium_max_mg === undefined) {
      validationWarnings.push("Warning: sodium_max_mg is missing or null.");
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-8">
      <div className="max-w-5xl mx-auto space-y-8">
        
        <div className="flex justify-between items-center bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Condition Application Debugger</h1>
            <p className="text-gray-500 mt-1">Verify health conditions and derived rules</p>
          </div>
          <button 
            onClick={refresh}
            className="px-4 py-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-md font-medium transition-colors"
          >
            Refresh Data
          </button>
        </div>

        {/* SECTION 5: VALIDATION WARNINGS */}
        {(validationWarnings.length > 0 || (context.warnings && context.warnings.length > 0)) && (
          <section className="bg-amber-50 border-l-4 border-amber-500 p-6 rounded-r-xl shadow-sm">
            <h2 className="text-xl font-bold text-amber-800 mb-3 flex items-center">
              <span>⚠️ Validation Warnings</span>
            </h2>
            <ul className="list-disc list-inside space-y-1 text-amber-700 ml-2">
              {validationWarnings.map((w, i) => <li key={`vw-${i}`}>{w}</li>)}
              {context.warnings?.map((w, i) => <li key={`cw-${i}`}>{w}</li>)}
            </ul>
          </section>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* SECTION 1: USER CONDITIONS */}
          <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">1. Stored Conditions</h2>
            {context.conditions && context.conditions.length > 0 ? (
              <div className="space-y-3">
                {context.conditions.map(c => (
                  <div key={c.id} className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                    <span className="font-semibold text-gray-800">{c.name}</span>
                    {c.severity && (
                      <span className="ml-2 px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full uppercase tracking-wide">
                        {c.severity}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 italic">No health conditions stored.</p>
            )}
          </section>

          {/* SECTION 4: USER PREFERENCES */}
          <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
            <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">4. User Preferences</h2>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-sm text-gray-500 font-medium">Diet Style</p>
                <p className="text-lg font-semibold text-gray-900 capitalize mt-1">
                  {context.user_preferences?.diet_style || 'Not set'}
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-sm text-gray-500 font-medium">Cuisine</p>
                <p className="text-lg font-semibold text-gray-900 capitalize mt-1">
                  {context.user_preferences?.cuisine || 'Not set'}
                </p>
              </div>
              <div className="p-3 bg-gray-50 rounded-lg border border-gray-100">
                <p className="text-sm text-gray-500 font-medium">Goal</p>
                <p className="text-lg font-semibold text-gray-900 capitalize mt-1">
                  {context.user_preferences?.goal?.replace('_', ' ') || 'Not set'}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* SECTION 2: CONDITION EXPLANATION */}
        <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">2. Condition Explanations</h2>
          {context.normalized_conditions && context.normalized_conditions.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {context.normalized_conditions.map(nc => (
                <div key={nc.key} className="p-4 bg-indigo-50 border border-indigo-100 rounded-xl">
                  <h3 className="text-lg font-bold text-indigo-900 mb-2">{nc.name}</h3>
                  <ul className="space-y-2">
                    {getExplanation(nc.key, nc.name).map((rule, idx) => (
                      <li key={idx} className="flex items-start">
                        <span className="text-indigo-500 mr-2">•</span>
                        <span className="text-indigo-800">{rule}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 italic">No conditions to explain.</p>
          )}
        </section>

        {/* SECTION 3: DERIVED RULES (IMPORTANT) */}
        <section className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900 mb-4 border-b pb-2">3. Derived Rules / Constraints</h2>
          {context.constraints && Object.keys(context.constraints).length > 0 ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {Object.entries(context.constraints).map(([key, value]) => {
                // Determine styling based on constraint type
                let bgColor = "bg-gray-50";
                let textColor = "text-gray-900";
                let borderColor = "border-gray-100";
                
                if (key.includes('target') || key.includes('min')) {
                  bgColor = "bg-emerald-50";
                  borderColor = "border-emerald-200";
                } else if (key.includes('max') || key.includes('limit')) {
                  bgColor = "bg-amber-50";
                  borderColor = "border-amber-200";
                }

                return (
                  <div key={key} className={`p-4 rounded-xl border ${bgColor} ${borderColor}`}>
                    <p className="text-xs text-gray-500 font-medium mb-1 truncate" title={key}>
                      {key}
                    </p>
                    <p className={`text-xl font-bold ${textColor}`}>
                      {value !== null && value !== undefined ? String(value) : 'null'}
                    </p>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 italic">No derived constraints found.</p>
          )}
        </section>

        {/* OPTIONAL: RAW JSON DEBUG VIEW */}
        <section className="bg-gray-900 rounded-xl shadow-sm overflow-hidden">
          <div className="bg-gray-800 px-4 py-2 border-b border-gray-700 flex justify-between items-center">
            <h3 className="text-sm font-mono text-gray-300">Raw context data (JSON)</h3>
          </div>
          <div className="p-4 overflow-auto max-h-96">
            <pre className="text-xs text-green-400 font-mono">
              {JSON.stringify(context, null, 2)}
            </pre>
          </div>
        </section>

      </div>
    </div>
  );
}
