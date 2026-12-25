'use client';

import React from 'react';
import { Utensils } from 'lucide-react';

interface EmptyStateProps {
  title:       string;
  description: string;
  action?:     { label: string; onClick: () => void };
  loading?:    boolean;
}

export function EmptyState({ title, description, action, loading }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center min-h-[40vh] text-center space-y-4">
      <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
        <Utensils className="w-6 h-6" />
      </div>
      <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      <p className="text-muted-foreground max-w-sm">{description}</p>
      {action && (
        <button
          onClick={action.onClick}
          disabled={loading}
          className="mt-2 px-6 py-2 bg-primary text-primary-foreground rounded-full font-medium hover:bg-primary/90 transition disabled:opacity-50"
        >
          {loading ? 'Generating...' : action.label}
        </button>
      )}
    </div>
  );
}

// default export for backward compatibility
export default EmptyState;
