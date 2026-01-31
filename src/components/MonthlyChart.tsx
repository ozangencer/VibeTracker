import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from '@/components/ui/chart';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import type { MonthlySummary } from '../types';

interface MonthlyChartProps {
  data: MonthlySummary[];
  months?: number;
}

const chartConfig = {
  totalHours: {
    label: 'Hours',
    color: 'var(--chart-3)',
  },
  commits: {
    label: 'Commits',
    color: 'var(--chart-4)',
  },
} satisfies ChartConfig;

export function MonthlyChart({ data, months = 12 }: MonthlyChartProps) {
  const chartData = useMemo(() => {
    const recentData = data.slice(-months);
    return recentData.map((m) => {
      const [year, month] = m.month.split('-');
      const date = new Date(parseInt(year), parseInt(month) - 1);
      return {
        month: m.month,
        displayMonth: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        totalHours: m.totalHours,
        commits: m.commits,
        daysWorked: m.daysWorked,
      };
    });
  }, [data, months]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Overview</CardTitle>
        <CardDescription>Last {months} months</CardDescription>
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
              content={
                <ChartTooltipContent
                  labelFormatter={(_, payload) => {
                    if (payload && payload[0]) {
                      const p = payload[0].payload;
                      return `${p.month} (${p.daysWorked} days worked)`;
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
