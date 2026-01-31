import { useState, useEffect, useCallback } from 'react';
import type { Config } from '@/types/config';
import { defaultConfig } from '@/types/config';

export function useConfig() {
  const [config, setConfig] = useState<Config>(defaultConfig);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadConfig() {
      try {
        const response = await fetch('/config.json');
        if (response.ok) {
          const data = await response.json();
          setConfig(data);
        }
      } catch (err) {
        console.error('Failed to load config:', err);
        setError('Failed to load configuration');
      } finally {
        setLoading(false);
      }
    }
    loadConfig();
  }, []);

  const saveConfig = useCallback(async (newConfig: Config) => {
    setSaving(true);
    setError(null);
    try {
      // In development, we'll save to localStorage as a fallback
      // The config.json file should be edited manually or via the sync script
      localStorage.setItem('vibetracker-config', JSON.stringify(newConfig));
      setConfig(newConfig);

      // Also try to write to file via a custom endpoint (if available)
      try {
        const response = await fetch('/api/config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(newConfig)
        });
        if (!response.ok) {
          // Fall back to localStorage only
          console.log('Config saved to localStorage (no API available)');
        }
      } catch {
        // API not available, localStorage is used
        console.log('Config saved to localStorage');
      }

      return true;
    } catch (err) {
      console.error('Failed to save config:', err);
      setError('Failed to save configuration');
      return false;
    } finally {
      setSaving(false);
    }
  }, []);

  // On mount, try to load from localStorage if fetch failed
  useEffect(() => {
    if (!loading && error) {
      const stored = localStorage.getItem('vibetracker-config');
      if (stored) {
        try {
          setConfig(JSON.parse(stored));
          setError(null);
        } catch {
          // Invalid stored config
        }
      }
    }
  }, [loading, error]);

  return { config, loading, error, saving, saveConfig };
}
