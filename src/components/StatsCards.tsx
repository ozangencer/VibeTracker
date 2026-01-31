import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Clock, DollarSign, Sparkles, FolderGit2 } from 'lucide-react';
import type { Stats } from '../types';

interface StatsCardsProps {
  stats: Stats;
}

export function StatsCards({ stats }: StatsCardsProps) {
  const formatHours = (hours: number) => {
    if (hours >= 1000) {
      return `${(hours / 1000).toFixed(1)}k`;
    }
    return hours.toFixed(1);
  };

  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return `${(num / 1000).toFixed(1)}k`;
    }
    return num.toLocaleString();
  };

  const formatCost = (cost: number) => {
    if (cost >= 1000) {
      return `$${(cost / 1000).toFixed(1)}k`;
    }
    return `$${cost.toFixed(2)}`;
  };

  const cards = [
    {
      title: 'Total Hours',
      value: formatHours(stats.totalHours),
      icon: Clock,
      description: `${stats.totalSessions} sessions`,
    },
    {
      title: 'Token Cost',
      value: formatCost(stats.totalCost),
      icon: DollarSign,
      description: `${formatNumber(stats.totalMessages)} messages`,
    },
    {
      title: 'Claude Sessions',
      value: formatNumber(stats.totalSessions),
      icon: Sparkles,
      description: `${stats.totalCommits} commits`,
    },
    {
      title: 'Active Projects',
      value: stats.totalProjects,
      icon: FolderGit2,
      description: stats.lastActivity ? `Last: ${stats.lastActivity}` : '',
    },
  ];

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
      {cards.map((card) => (
        <Card key={card.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{card.title}</CardTitle>
            <card.icon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{card.value}</div>
            <p className="text-xs text-muted-foreground">{card.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
