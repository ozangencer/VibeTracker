import { useState, useEffect, useCallback } from 'react';
import type { WorkData } from '../types';

export function useWorkData() {
  const [data, setData] = useState<WorkData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    try {
      // Add cache-busting query param
      const response = await fetch(`/data/work-sessions.json?t=${Date.now()}`);
      if (!response.ok) {
        throw new Error('Failed to load data');
      }
      const json = await response.json();
      setData(json);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const refetch = useCallback(async () => {
    await loadData();
  }, [loadData]);

  return { data, loading, error, refetch };
}
