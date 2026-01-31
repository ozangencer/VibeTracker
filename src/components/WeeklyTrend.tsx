import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { LineChart, Line, XAxis, YAxis, CartesianGrid } from 'recharts';
import type { WeeklySummary } from '../types';

interface WeeklyTrendProps {
  data: WeeklySummary[];
  weeks?: number;
}

const chartConfig = {
  totalHours: {
    label: 'Hours',
    color: 'var(--chart-1)',
  },
  commits: {
    label: 'Commits',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;

export function WeeklyTrend({ data, weeks = 12 }: WeeklyTrendProps) {
  const chartData = useMemo(() => {
    const recentData = data.slice(-weeks);
    return recentData.map((w) => ({
      weekStart: w.weekStart,
      displayWeek: new Date(w.weekStart).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      totalHours: w.totalHours,
      commits: w.commits,
      daysWorked: w.daysWorked,
    }));
  }, [data, weeks]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Weekly Trend</CardTitle>
        <CardDescription>Last {weeks} weeks</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="displayWeek"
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
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    if (payload && payload[0]) {
                      const p = payload[0].payload;
                      return `Week of ${p.weekStart} (${p.daysWorked} days)`;
                    }
                    return '';
                  }}
                />
              }
            />
            <Line
              yAxisId="hours"
              type="monotone"
              dataKey="totalHours"
              stroke="var(--color-totalHours)"
              strokeWidth={2}
              dot={false}
            />
            <Line
              yAxisId="commits"
              type="monotone"
              dataKey="commits"
              stroke="var(--color-commits)"
              strokeWidth={2}
              dot={false}
            />
          </LineChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
