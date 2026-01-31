import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { PieChart, Pie, Cell } from 'recharts';
import { Clock, DollarSign, Code, FileCode } from 'lucide-react';
import type { ProjectSummary } from '../types';

interface ProjectBreakdownProps {
  data: ProjectSummary[];
}

const COLORS = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
];

function formatLines(lines: number): string {
  if (lines >= 1000000) {
    return `${(lines / 1000000).toFixed(1)}M`;
  }
  if (lines >= 1000) {
    return `${(lines / 1000).toFixed(0)}k`;
  }
  return lines.toString();
}

export function ProjectBreakdown({ data }: ProjectBreakdownProps) {
  const chartConfig = useMemo(() => {
    const config: ChartConfig = {};
    data.slice(0, 10).forEach((project, index) => {
      config[project.project] = {
        label: project.project,
        color: COLORS[index % COLORS.length],
      };
    });
    return config;
  }, [data]);

  const chartData = useMemo(() => {
    const top = data.slice(0, 5);
    const otherHours = data.slice(5).reduce((sum, p) => sum + p.totalHours, 0);
    const result = top.map((p, i) => ({
      name: p.project,
      value: Math.round(p.totalHours * 10) / 10,
      fill: COLORS[i % COLORS.length],
    }));
    if (otherHours > 0) {
      result.push({
        name: 'Others',
        value: Math.round(otherHours * 10) / 10,
        fill: 'var(--muted)',
      });
    }
    return result;
  }, [data]);

  const totalHours = data.reduce((sum, p) => sum + p.totalHours, 0);
  const hasCodeStats = data.length > 0 && data[0]?.codeStats;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Project Distribution</CardTitle>
        <CardDescription>Hours by project</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex flex-col lg:flex-row gap-6">
          <ChartContainer config={chartConfig} className="h-[250px] w-full lg:w-2/5">
            <PieChart>
              <ChartTooltip
                content={
                  <ChartTooltipContent
                    formatter={(value, name) => (
                      <div className="flex items-center gap-2">
                        <span>{name}</span>
                        <span className="font-bold">{value}h</span>
                        <span className="text-muted-foreground">
                          ({((Number(value) / totalHours) * 100).toFixed(1)}%)
                        </span>
                      </div>
                    )}
                  />
                }
              />
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={2}
                dataKey="value"
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
            </PieChart>
          </ChartContainer>

          <div className="flex-1 min-w-0 overflow-hidden">
            {/* Header */}
            <TooltipProvider delayDuration={100}>
              <div className="flex items-center gap-1 pb-2 mb-2 border-b text-[10px] text-muted-foreground">
                <div className="flex-1 min-w-0">Project</div>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="w-11 text-right shrink-0 cursor-help">
                      <Clock className="h-3 w-3 inline" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>Hours</TooltipContent>
                </Tooltip>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <div className="w-11 text-right shrink-0 cursor-help">
                      <DollarSign className="h-3 w-3 inline" />
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>Cost</TooltipContent>
                </Tooltip>
                {hasCodeStats && (
                  <>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="w-10 text-right shrink-0 cursor-help">
                          <Code className="h-3 w-3 inline" />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>Lines of code</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <div className="w-8 text-right shrink-0 cursor-help">
                          <FileCode className="h-3 w-3 inline" />
                        </div>
                      </TooltipTrigger>
                      <TooltipContent>Files</TooltipContent>
                    </Tooltip>
                  </>
                )}
              </div>
            </TooltipProvider>

            {/* Project rows */}
            <div className="space-y-0.5">
              {data.slice(0, 8).map((project, index) => (
                <div
                  key={project.project}
                  className="flex items-center gap-1 py-1 px-1 rounded hover:bg-muted/50 transition-colors"
                >
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <div
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: COLORS[index % COLORS.length] }}
                    />
                    <span className="text-xs truncate">{project.project}</span>
                  </div>
                  <div className="w-11 text-right text-xs font-medium shrink-0">
                    {project.totalHours.toFixed(1)}
                  </div>
                  <div className="w-11 text-right text-xs text-muted-foreground shrink-0">
                    ${project.cost >= 1000 ? `${(project.cost/1000).toFixed(1)}k` : project.cost.toFixed(0)}
                  </div>
                  {hasCodeStats && (
                    <>
                      <div className="w-10 text-right text-xs text-muted-foreground shrink-0">
                        {project.codeStats ? formatLines(project.codeStats.lines) : '-'}
                      </div>
                      <div className="w-8 text-right text-xs text-muted-foreground shrink-0">
                        {project.codeStats?.files ?? '-'}
                      </div>
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
