import { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Checkbox } from '@/components/ui/checkbox';
import { StatsCards } from './StatsCards';
import { DailyChart } from './DailyChart';
import { WeeklyTrend } from './WeeklyTrend';
import { MonthlyChart } from './MonthlyChart';
import { ProjectBreakdown } from './ProjectBreakdown';
import { ActivityTimeline } from './ActivityTimeline';
import { ThemeToggle } from './ThemeToggle';
import { useFilteredData } from '@/hooks/useFilteredData';
import { Settings, RefreshCw } from 'lucide-react';
import type { WorkData } from '../types';

interface DashboardProps {
  data: WorkData;
  onOpenSettings?: () => void;
  onSync?: () => Promise<void>;
}

export function Dashboard({ data, onOpenSettings, onSync }: DashboardProps) {
  const [selectedProject, setSelectedProject] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [showHours, setShowHours] = useState(true);
  const [showCommits, setShowCommits] = useState(true);
  const filteredData = useFilteredData(data, selectedProject);

  const handleProjectChange = (value: string) => {
    setSelectedProject(value === 'all' ? null : value);
  };

  const handleSync = async () => {
    if (syncing || !onSync) return;
    setSyncing(true);
    try {
      await onSync();
    } finally {
      setSyncing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">VibeTracker</h1>
            <p className="text-sm text-muted-foreground">
              Work session analytics • Last synced: {new Date(data.generatedAt).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-4">
            <Select value={selectedProject || 'all'} onValueChange={handleProjectChange}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="All Projects" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Projects</SelectItem>
                {data.projects.map((project) => (
                  <SelectItem key={project.project} value={project.project}>
                    {project.project}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <TooltipProvider delayDuration={100}>
              {onSync && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={handleSync}
                      disabled={syncing}
                    >
                      <RefreshCw className={`h-5 w-5 ${syncing ? 'animate-spin' : ''}`} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Sync data</TooltipContent>
                </Tooltip>
              )}
              <ThemeToggle />
              {onOpenSettings && (
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="icon" onClick={onOpenSettings}>
                      <Settings className="h-5 w-5" />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>Settings</TooltipContent>
                </Tooltip>
              )}
            </TooltipProvider>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6">
        <StatsCards stats={filteredData.stats} />

        <Tabs defaultValue="daily" className="space-y-4">
          <div className="flex items-center justify-between">
            <TabsList>
              <TabsTrigger value="daily">Daily</TabsTrigger>
              <TabsTrigger value="monthly">Monthly</TabsTrigger>
              <TabsTrigger value="weekly">Weekly (Time-Series)</TabsTrigger>
            </TabsList>
            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox
                  checked={showHours}
                  onCheckedChange={(checked) => setShowHours(checked === true)}
                />
                <span>Hours</span>
              </label>
              <label className="flex items-center gap-2 text-sm cursor-pointer">
                <Checkbox
                  checked={showCommits}
                  onCheckedChange={(checked) => setShowCommits(checked === true)}
                />
                <span>Commits</span>
              </label>
            </div>
          </div>

          <TabsContent value="daily" className="space-y-4">
            <DailyChart
              sessions={filteredData.sessions}
              projects={data.projects}
              days={30}
              showHours={showHours}
              showCommits={showCommits}
            />
          </TabsContent>

          <TabsContent value="monthly" className="space-y-4">
            <MonthlyChart
              sessions={filteredData.sessions}
              projects={data.projects}
              months={12}
              showHours={showHours}
              showCommits={showCommits}
            />
          </TabsContent>

          <TabsContent value="weekly" className="space-y-4">
            <WeeklyTrend data={filteredData.weekly} weeks={12} />
          </TabsContent>
        </Tabs>

        <div className="grid gap-6 lg:grid-cols-2">
          <ProjectBreakdown data={selectedProject ? filteredData.projects : data.projects} />
          <ActivityTimeline sessions={filteredData.sessions} projects={data.projects} limit={8} />
        </div>
      </main>
    </div>
  );
}
