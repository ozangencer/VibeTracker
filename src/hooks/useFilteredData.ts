import { useMemo } from 'react';
import type { WorkData, DailySummary, WeeklySummary, MonthlySummary } from '../types';

export function useFilteredData(data: WorkData, selectedProject: string | null) {
  return useMemo(() => {
    if (!selectedProject) {
      return data;
    }

    // Filter sessions by project
    const filteredSessions = data.sessions.filter(s => s.project === selectedProject);

    // Recalculate daily summaries
    const dailyMap = new Map<string, DailySummary>();
    for (const session of filteredSessions) {
      const existing = dailyMap.get(session.date);
      if (existing) {
        existing.totalHours += session.estimatedHours;
        existing.commits += session.commits;
        existing.messages += session.messages;
        existing.sessions += session.sessions;
        existing.cost += session.cost || 0;
        if (!existing.projects.includes(session.project)) {
          existing.projects.push(session.project);
        }
      } else {
        dailyMap.set(session.date, {
          date: session.date,
          totalHours: session.estimatedHours,
          commits: session.commits,
          messages: session.messages,
          sessions: session.sessions,
          cost: session.cost || 0,
          projects: [session.project],
        });
      }
    }
    const daily = Array.from(dailyMap.values())
      .map(d => ({ ...d, totalHours: Math.round(d.totalHours * 100) / 100, cost: Math.round(d.cost * 100) / 100 }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Recalculate weekly summaries
    const weeklyMap = new Map<string, WeeklySummary>();
    for (const day of daily) {
      const date = new Date(day.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay());
      const weekKey = weekStart.toISOString().split('T')[0];

      const existing = weeklyMap.get(weekKey);
      if (existing) {
        existing.totalHours += day.totalHours;
        existing.commits += day.commits;
        existing.messages += day.messages;
        existing.sessions += day.sessions;
        existing.cost += day.cost;
        existing.daysWorked++;
        day.projects.forEach(p => {
          if (!existing.projects.includes(p)) existing.projects.push(p);
        });
      } else {
        weeklyMap.set(weekKey, {
          weekStart: weekKey,
          totalHours: day.totalHours,
          commits: day.commits,
          messages: day.messages,
          sessions: day.sessions,
          cost: day.cost,
          daysWorked: 1,
          projects: [...day.projects],
        });
      }
    }
    const weekly = Array.from(weeklyMap.values())
      .map(w => ({ ...w, totalHours: Math.round(w.totalHours * 100) / 100, cost: Math.round(w.cost * 100) / 100 }))
      .sort((a, b) => a.weekStart.localeCompare(b.weekStart));

    // Recalculate monthly summaries
    const monthlyMap = new Map<string, MonthlySummary>();
    for (const day of daily) {
      const monthKey = day.date.substring(0, 7);

      const existing = monthlyMap.get(monthKey);
      if (existing) {
        existing.totalHours += day.totalHours;
        existing.commits += day.commits;
        existing.messages += day.messages;
        existing.sessions += day.sessions;
        existing.cost += day.cost;
        existing.daysWorked++;
        day.projects.forEach(p => {
          if (!existing.projects.includes(p)) existing.projects.push(p);
        });
      } else {
        monthlyMap.set(monthKey, {
          month: monthKey,
          totalHours: day.totalHours,
          commits: day.commits,
          messages: day.messages,
          sessions: day.sessions,
          cost: day.cost,
          daysWorked: 1,
          projects: [...day.projects],
        });
      }
    }
    const monthly = Array.from(monthlyMap.values())
      .map(m => ({ ...m, totalHours: Math.round(m.totalHours * 100) / 100, cost: Math.round(m.cost * 100) / 100 }))
      .sort((a, b) => a.month.localeCompare(b.month));

    // Filter projects
    const projects = data.projects.filter(p => p.project === selectedProject);

    // Recalculate stats
    const totalHours = Math.round(filteredSessions.reduce((sum, s) => sum + s.estimatedHours, 0) * 100) / 100;
    const totalCommits = filteredSessions.reduce((sum, s) => sum + s.commits, 0);
    const totalMessages = filteredSessions.reduce((sum, s) => sum + s.messages, 0);
    const totalSessionCount = filteredSessions.reduce((sum, s) => sum + s.sessions, 0);
    const totalCost = Math.round(filteredSessions.reduce((sum, s) => sum + (s.cost || 0), 0) * 100) / 100;

    return {
      ...data,
      sessions: filteredSessions,
      daily,
      weekly,
      monthly,
      projects,
      stats: {
        ...data.stats,
        totalProjects: 1,
        totalSessions: totalSessionCount,
        totalCommits,
        totalMessages,
        totalHours,
        totalCost,
        firstActivity: daily[0]?.date || null,
        lastActivity: daily[daily.length - 1]?.date || null,
      },
    };
  }, [data, selectedProject]);
}
