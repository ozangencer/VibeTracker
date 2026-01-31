import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import type { DailySummary } from '../types';

interface DailyChartProps {
  data: DailySummary[];
  days?: number;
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

export function DailyChart({ data, days = 30 }: DailyChartProps) {
  const chartData = useMemo(() => {
    const recentData = data.slice(-days);
    return recentData.map((d) => ({
      date: d.date,
      displayDate: new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      totalHours: d.totalHours,
      commits: d.commits,
    }));
  }, [data, days]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Daily Activity</CardTitle>
        <CardDescription>Last {days} days of work</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig} className="h-[300px] w-full">
          <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} />
            <XAxis
              dataKey="displayDate"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              fontSize={12}
              interval="preserveStartEnd"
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
                      return payload[0].payload.date;
                    }
                    return '';
                  }}
                />
              }
            />
            <Bar
              yAxisId="hours"
              dataKey="totalHours"
              fill="var(--color-totalHours)"
              radius={[4, 4, 0, 0]}
            />
            <Bar
              yAxisId="commits"
              dataKey="commits"
              fill="var(--color-commits)"
              radius={[4, 4, 0, 0]}
            />
          </BarChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
