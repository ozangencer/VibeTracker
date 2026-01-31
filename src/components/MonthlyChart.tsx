import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, type ChartConfig } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import type { WorkSession, ProjectSummary } from '../types';

interface MonthlyChartProps {
  sessions: WorkSession[];
  projects: ProjectSummary[];
  months?: number;
  showHours?: boolean;
  showCommits?: boolean;
}

const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

export function MonthlyChart({ sessions, projects, months = 12, showHours = true, showCommits = true }: MonthlyChartProps) {
  // Get top projects by hours (same order as ProjectBreakdown)
  const topProjects = useMemo(() => {
    return projects.slice(0, 5).map(p => p.project);
  }, [projects]);

  const chartConfig = useMemo(() => {
    const config: ChartConfig = {
      commits: {
        label: 'Commits',
        color: 'var(--chart-4)',
      },
    };
    topProjects.forEach((project, index) => {
      config[project] = {
        label: project,
        color: COLORS[index % COLORS.length],
      };
    });
    config['Others'] = {
      label: 'Others',
      color: 'var(--muted)',
    };
    return config;
  }, [topProjects]);

  const chartData = useMemo(() => {
    // Group sessions by month
    const byMonth = new Map<string, Map<string, number>>();
    const commitsByMonth = new Map<string, number>();
    const daysWorkedByMonth = new Map<string, Set<string>>();

    for (const session of sessions) {
      const monthKey = session.date.substring(0, 7); // YYYY-MM

      if (!byMonth.has(monthKey)) {
        byMonth.set(monthKey, new Map());
        daysWorkedByMonth.set(monthKey, new Set());
      }

      const monthMap = byMonth.get(monthKey)!;
      const current = monthMap.get(session.project) || 0;
      monthMap.set(session.project, current + session.estimatedHours);

      // Track commits
      const currentCommits = commitsByMonth.get(monthKey) || 0;
      commitsByMonth.set(monthKey, currentCommits + session.commits);

      // Track days worked
      daysWorkedByMonth.get(monthKey)!.add(session.date);
    }

    // Get all months, sort, and take last N
    const allMonths = Array.from(byMonth.keys()).sort();
    const recentMonths = allMonths.slice(-months);

    return recentMonths.map(monthKey => {
      const projectHours = byMonth.get(monthKey)!;
      const [year, month] = monthKey.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1);

      const row: Record<string, number | string> = {
        month: monthKey,
        displayMonth: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        commits: commitsByMonth.get(monthKey) || 0,
        daysWorked: daysWorkedByMonth.get(monthKey)?.size || 0,
      };

      // Add hours for top projects
      let othersHours = 0;
      for (const [project, hours] of projectHours) {
        if (topProjects.includes(project)) {
          row[project] = Math.round(hours * 100) / 100;
        } else {
          othersHours += hours;
        }
      }

      // Ensure all top projects have a value (even if 0)
      for (const project of topProjects) {
        if (!(project in row)) {
          row[project] = 0;
        }
      }

      if (othersHours > 0) {
        row['Others'] = Math.round(othersHours * 100) / 100;
      }

      return row;
    });
  }, [sessions, topProjects, months]);

  // Check if we have "Others" in any month
  const hasOthers = chartData.some(d => (d['Others'] as number) > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Overview</CardTitle>
        <CardDescription>Last {months} months by project</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="displayMonth"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
            />
            <YAxis
              yAxisId="hours"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
              tickFormatter={(v) => `${v}h`}
            />
            <YAxis
              yAxisId="commits"
              orientation="right"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
            />
            <ChartTooltip
              content={({ active, payload }) => {
                if (!active || !payload?.length) return null;
                const data = payload[0]?.payload;

                // Filter and sort: hours first (descending), then commits
                const hourItems = payload
                  .filter(p => p.dataKey !== 'commits' && (p.value as number) > 0)
                  .sort((a, b) => (b.value as number) - (a.value as number));
                const commitItem = payload.find(p => p.dataKey === 'commits');

                const totalHours = hourItems.reduce((sum, p) => sum + (p.value as number), 0);

                return (
                  <div className="rounded-lg border bg-background p-2 shadow-sm">
                    <div className="font-medium mb-1">{data.month} ({data.daysWorked} days)</div>
                    {hourItems.map((item, i) => (
                      <div key={i} className="flex items-center gap-2 text-sm">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-muted-foreground">{item.name}</span>
                        <span className="font-medium ml-auto">{(item.value as number).toFixed(1)}h</span>
                      </div>
                    ))}
                    {hourItems.length > 1 && (
                      <div className="flex items-center gap-2 text-sm border-t mt-1 pt-1">
                        <span className="text-muted-foreground">Total</span>
                        <span className="font-medium ml-auto">{totalHours.toFixed(1)}h</span>
                      </div>
                    )}
                    {commitItem && (commitItem.value as number) > 0 && (
                      <div className="flex items-center gap-2 text-sm border-t mt-1 pt-1">
                        <div
                          className="w-2 h-2 rounded-full"
                          style={{ backgroundColor: commitItem.color }}
                        />
                        <span className="text-muted-foreground">Commits</span>
                        <span className="font-medium ml-auto">{commitItem.value}</span>
                      </div>
                    )}
                  </div>
                );
              }}
            />
            {/* Stacked bars for projects */}
            {showHours && topProjects.map((project, index) => (
              <Bar
                key={project}
                yAxisId="hours"
                dataKey={project}
                stackId="hours"
                fill={COLORS[index % COLORS.length]}
                radius={index === topProjects.length - 1 && !hasOthers ? [4, 4, 0, 0] : [0, 0, 0, 0]}
              />
            ))}
            {showHours && hasOthers && (
              <Bar
                yAxisId="hours"
                dataKey="Others"
                stackId="hours"
                fill="var(--muted)"
                radius={[4, 4, 0, 0]}
              />
            )}
            {/* Commits bar */}
            {showCommits && (
              <Bar
                yAxisId="commits"
                dataKey="commits"
                fill="var(--chart-4)"
                radius={[4, 4, 0, 0]}
                opacity={0.7}
              />
            )}
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
