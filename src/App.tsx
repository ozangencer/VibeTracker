import { useState, useCallback, useEffect, useRef } from 'react';
import { useWorkData } from './hooks/useWorkData';
import { useConfig } from './hooks/useConfig';
import { Dashboard } from './components/Dashboard';
import { Settings } from './components/Settings';

type View = 'dashboard' | 'settings';

// Sync interval: 5 minutes
const SYNC_INTERVAL_MS = 5 * 60 * 1000;

function App() {
  const { data, loading, error, refetch } = useWorkData();
  const { config, saving, saveConfig } = useConfig();
  const [view, setView] = useState<View>('dashboard');
  const initialSyncDone = useRef(false);

  const handleSync = useCallback(async () => {
    const response = await fetch('/api/sync', { method: 'POST' });
    const result = await response.json();
    if (!result.success) {
      throw new Error(result.error || 'Sync failed');
    }
    await refetch();
  }, [refetch]);

  // Auto-sync on app load
  useEffect(() => {
    if (!initialSyncDone.current) {
      initialSyncDone.current = true;
      handleSync().catch(console.error);
    }
  }, [handleSync]);

  // Periodic sync every 5 minutes
  useEffect(() => {
    const interval = setInterval(() => {
      handleSync().catch(console.error);
    }, SYNC_INTERVAL_MS);

    return () => clearInterval(interval);
  }, [handleSync]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading work data...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-destructive text-lg">Error loading data</p>
          <p className="text-muted-foreground mt-2">{error}</p>
          <p className="text-sm text-muted-foreground mt-4">
            Run <code className="bg-muted px-2 py-1 rounded">npm run sync</code> to generate data
          </p>
        </div>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <p className="text-muted-foreground">No data available</p>
          <p className="text-sm text-muted-foreground mt-2">
            Run <code className="bg-muted px-2 py-1 rounded">npm run sync</code> to generate data
          </p>
        </div>
      </div>
    );
  }

  if (view === 'settings') {
    return (
      <Settings
        config={config}
        saving={saving}
        onSave={saveConfig}
        onBack={() => setView('dashboard')}
      />
    );
  }

  return (
    <Dashboard
      data={data}
      onOpenSettings={() => setView('settings')}
      onSync={handleSync}
    />
  );
}

export default App;
