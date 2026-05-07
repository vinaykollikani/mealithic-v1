"use client";

import React from 'react';
import { AlertCircle, CheckCircle, AlertTriangle, RefreshCw } from 'lucide-react';
import { DebugMealContext } from '@/hooks/useDebugMealContext';

interface DebugPanelProps {
  context: DebugMealContext | null;
  loading: boolean;
  error: string | null;
  onRefresh: () => void;
}

export function DebugPanel({ context, loading, error, onRefresh }: DebugPanelProps) {
  if (loading) {
    return (
      <section className="bg-gray-900 border border-gray-700 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-gray-100 text-sm">🔍 Debug: Meal Generation Context</h2>
          <button
            onClick={onRefresh}
            disabled={true}
            className="inline-flex items-center gap-2 px-2 py-1 text-xs rounded-lg bg-gray-800 text-gray-400 disabled:opacity-50"
          >
            <RefreshCw className="w-3 h-3 animate-spin" />
          </button>
        </div>
        <div className="space-y-2">
          <div className="h-6 bg-gray-800 rounded animate-pulse" />
          <div className="h-6 bg-gray-800 rounded animate-pulse" />
          <div className="h-6 bg-gray-800 rounded animate-pulse" />
        </div>
      </section>
    );
  }

  if (error || !context) {
    return (
      <section className="bg-red-950 border border-red-800 rounded-2xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-bold text-red-100 text-sm">🔍 Debug: Error Loading Context</h2>
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-2 px-2 py-1 text-xs rounded-lg bg-red-900 text-red-100 hover:bg-red-800"
          >
            <RefreshCw className="w-3 h-3" />
            Retry
          </button>
        </div>
        <p className="text-xs text-red-100">{error || 'Failed to load debug context'}</p>
      </section>
    );
  }

  // Color coding for constraint values
  const getConstraintClass = (key: string, value: any) => {
    if (value === null || value === undefined || value === 0) {
      return 'text-amber-400';
    }
    return 'text-green-400';
  };

  return (
    <section className="bg-gray-900 border border-gray-700 rounded-2xl p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-gray-100 text-sm">🔍 Debug: Meal Generation Context</h2>
        <button
          onClick={onRefresh}
          className="inline-flex items-center gap-2 px-2 py-1 text-xs rounded-lg bg-gray-800 text-gray-300 hover:bg-gray-700"
        >
          <RefreshCw className="w-3 h-3" />
          Refresh
        </button>
      </div>

      {/* Warnings */}
      {context.warnings && context.warnings.length > 0 && (
        <div className="space-y-2">
          {context.warnings.map((warning, i) => (
            <div key={i} className="flex items-start gap-3 p-3 bg-amber-950 border border-amber-800 rounded-xl">
              <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-100">{warning}</p>
            </div>
          ))}
        </div>
      )}

      {/* Conditions */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          {context.conditions_count > 0 ? (
            <CheckCircle className="w-4 h-4 text-green-500" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-500" />
          )}
          <h3 className="font-semibold text-gray-200 text-xs uppercase tracking-wide">
            Conditions ({context.conditions_count})
          </h3>
        </div>
        {context.conditions && context.conditions.length > 0 ? (
          <div className="space-y-2 pl-6">
            {context.conditions.map((cond, i) => (
              <div key={i} className="text-xs text-gray-300">
                <span className="font-mono bg-gray-800 px-2 py-0.5 rounded">
                  {cond.name}
                </span>
                <span className="ml-2 text-gray-500">
                  severity: <span className="text-gray-400">{cond.severity}</span>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-amber-300 pl-6">⚠️ No conditions set</p>
        )}
      </div>

      {/* Normalized Conditions */}
      {context.normalized_conditions && context.normalized_conditions.length > 0 && (
        <div className="space-y-2">
          <h3 className="font-semibold text-gray-200 text-xs uppercase tracking-wide">
            Normalized Keys (for filtering)
          </h3>
          <div className="space-y-1 pl-6">
            {context.normalized_conditions.map((cond, i) => (
              <div key={i} className="text-xs text-gray-300">
                <span className="font-mono bg-gray-800 px-2 py-0.5 rounded text-blue-400">
                  {cond.key}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Constraints */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          {context.constraints && Object.keys(context.constraints).length > 0 ? (
            <CheckCircle className="w-4 h-4 text-green-500" />
          ) : (
            <AlertCircle className="w-4 h-4 text-amber-500" />
          )}
          <h3 className="font-semibold text-gray-200 text-xs uppercase tracking-wide">
            Computed Constraints
          </h3>
        </div>
        <div className="space-y-1 pl-6 bg-gray-800/50 rounded-lg p-3">
          {context.constraints && Object.entries(context.constraints).length > 0 ? (
            Object.entries(context.constraints)
              .slice(0, 12)
              .map(([key, value], i) => (
                <div key={i} className="flex justify-between text-xs font-mono text-gray-300">
                  <span className="text-gray-400">{key}:</span>
                  <span className={getConstraintClass(key, value)}>
                    {typeof value === 'number' ? value.toFixed(1) : String(value)}
                  </span>
                </div>
              ))
          ) : (
            <p className="text-xs text-amber-300">⚠️ No constraints computed</p>
          )}
          {Object.keys(context.constraints).length > 12 && (
            <p className="text-xs text-gray-500 mt-2">
              ... and {Object.keys(context.constraints).length - 12} more
            </p>
          )}
        </div>
      </div>

      {/* User Preferences */}
      <div className="space-y-2">
        <h3 className="font-semibold text-gray-200 text-xs uppercase tracking-wide">
          User Preferences
        </h3>
        <div className="space-y-1 pl-6 bg-gray-800/50 rounded-lg p-3">
          <div className="flex justify-between text-xs font-mono text-gray-300">
            <span className="text-gray-400">diet_style:</span>
            <span className={context.user_preferences.diet_style !== 'not_set' ? 'text-blue-400' : 'text-amber-400'}>
              {context.user_preferences.diet_style}
            </span>
          </div>
          <div className="flex justify-between text-xs font-mono text-gray-300">
            <span className="text-gray-400">cuisine:</span>
            <span className={context.user_preferences.cuisine !== 'not_set' ? 'text-blue-400' : 'text-amber-400'}>
              {context.user_preferences.cuisine}
            </span>
          </div>
          <div className="flex justify-between text-xs font-mono text-gray-300">
            <span className="text-gray-400">goal:</span>
            <span className="text-blue-400">{context.user_preferences.goal}</span>
          </div>
          <div className="flex justify-between text-xs font-mono text-gray-300">
            <span className="text-gray-400">activity_level:</span>
            <span className="text-blue-400">{context.user_preferences.activity_level}</span>
          </div>
        </div>
      </div>

      {/* Templates */}
      <div className="space-y-2">
        <h3 className="font-semibold text-gray-200 text-xs uppercase tracking-wide">
          Template Filtering
        </h3>
        <div className="space-y-1 pl-6 bg-gray-800/50 rounded-lg p-3">
          <div className="flex justify-between text-xs font-mono text-gray-300">
            <span className="text-gray-400">total_templates:</span>
            <span className={context.templates.total_count > 0 ? 'text-green-400' : 'text-red-400'}>
              {context.templates.total_count}
            </span>
          </div>
          <div className="flex justify-between text-xs font-mono text-gray-300">
            <span className="text-gray-400">after_diet_filter:</span>
            <span className={context.templates.after_diet_filter >= 3 ? 'text-green-400' : 'text-amber-400'}>
              {context.templates.after_diet_filter}
            </span>
          </div>
          <div className="flex justify-between text-xs font-mono text-gray-300">
            <span className="text-gray-400">rejected:</span>
            <span className="text-red-400">{context.templates.rejected_count}</span>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {context.templates.after_diet_filter >= 3
              ? '✅ Sufficient templates available'
              : '⚠️ WARNING: Very few templates after filtering'}
          </p>
        </div>
      </div>

      {/* Timestamp */}
      <div className="flex items-center justify-between pt-3 border-t border-gray-700">
        <span className="text-xs text-gray-500">
          Last updated: {new Date(context.timestamp).toLocaleTimeString()}
        </span>
        <code className="text-xs text-gray-600 font-mono">{context.user_id.substring(0, 8)}...</code>
      </div>
    </section>
  );
}
