import { useEffect, useState } from 'react';
import { getDebugMealContext } from '@/services/api';

export interface DebugMealContext {
  user_id: string;
  timestamp: string;
  conditions_count: number;
  conditions: Array<{
    id: number;
    name: string;
    severity: string;
  }>;
  normalized_conditions: Array<{
    id: number;
    name: string;
    severity: string;
    key: string;
  }>;
  constraints: Record<string, any>;
  user_preferences: {
    diet_style: string;
    cuisine: string;
    goal: string;
    activity_level: string;
  };
  templates: {
    total_count: number;
    after_diet_filter: number;
    rejected_count: number;
  };
  warnings: string[];
}

export function useDebugMealContext() {
  const [context, setContext] = useState<DebugMealContext | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchDebugContext() {
      try {
        setLoading(true);
        setError(null);

        const data = await getDebugMealContext();
        
        // handle() in api.ts unwraps the response, so we get the data directly
        if (data && typeof data === 'object' && 'user_id' in data) {
          setContext(data as DebugMealContext);
        } else {
          throw new Error('Invalid response format: missing required fields');
        }
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Unknown error';
        console.error('[useDebugMealContext] Error:', message);
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    fetchDebugContext();
  }, []);

  const refresh = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getDebugMealContext();
      if (data && typeof data === 'object' && 'user_id' in data) {
        setContext(data as DebugMealContext);
      } else {
        throw new Error('Invalid response format: missing required fields');
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return {
    context,
    loading,
    error,
    refresh,
  };
}
