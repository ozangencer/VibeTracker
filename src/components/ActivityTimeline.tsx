import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Sparkles } from 'lucide-react';
import type { WorkSession, ProjectSummary } from '../types';

interface ActivityTimelineProps {
  sessions: WorkSession[];
  projects?: ProjectSummary[];
  limit?: number;
}

const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

export function ActivityTimeline({ sessions, projects = [], limit = 10 }: ActivityTimelineProps) {
  const recentSessions = useMemo(() => {
    return [...sessions]
      .sort((a, b) => {
        // Sort by lastActivity descending (most recent first)
        const aTime = a.lastActivity ? new Date(a.lastActivity).getTime() : 0;
        const bTime = b.lastActivity ? new Date(b.lastActivity).getTime() : 0;
        return bTime - aTime;
      })
      .slice(0, limit);
  }, [sessions, limit]);

  // Create a map of project name to color based on hours ranking
  const projectColorMap = useMemo(() => {
    const map = new Map<string, string>();
    projects.forEach((project, index) => {
      map.set(project.project, COLORS[index % COLORS.length]);
    });
    return map;
  }, [projects]);

  const getProjectColor = (projectName: string) => {
    return projectColorMap.get(projectName) || 'var(--muted-foreground)';
  };

  const formatTime = (isoString: string | null) => {
    if (!isoString) return '--:--';
    return new Date(isoString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    }
    if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    }
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Recent Activity</CardTitle>
        <CardDescription>Latest work sessions</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {recentSessions.map((session, index) => {
            const projectColor = getProjectColor(session.project);
            return (
              <div
                key={`${session.date}-${session.project}-${index}`}
                className="flex gap-3 p-2 rounded-lg hover:bg-muted/50 transition-colors"
                style={{
                  borderLeft: `3px solid ${projectColor}`,
                }}
              >
                <div className="flex flex-col items-center">
                  <div
                    className="w-8 h-8 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `color-mix(in srgb, ${projectColor} 20%, transparent)` }}
                  >
                    <Sparkles className="w-4 h-4" style={{ color: projectColor }} />
                  </div>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium truncate">{session.project}</span>
                    <span className="text-xs text-muted-foreground shrink-0">
                      {formatDate(session.date)}
                    </span>
                  </div>
                  <div className="text-sm text-muted-foreground mt-0.5">
                    {session.sessions > 0 && (
                      <>{session.sessions} session{session.sessions !== 1 ? 's' : ''} • </>
                    )}
                    {session.messages} msg{session.messages !== 1 ? 's' : ''} •{' '}
                    {session.estimatedHours.toFixed(1)}h
                    {session.commits > 0 && (
                      <> • {session.commits} commit{session.commits !== 1 ? 's' : ''}</>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground/70 mt-0.5">
                    {formatTime(session.firstActivity)} - {formatTime(session.lastActivity)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
