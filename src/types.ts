export interface WorkSession {
  date: string;
  project: string;
  commits: number;
  messages: number;
  sessions: number;
  estimatedHours: number;
  cost: number;
  firstActivity: string | null;
  lastActivity: string | null;
}

export interface DailySummary {
  date: string;
  totalHours: number;
  projects: string[];
  commits: number;
  messages: number;
  sessions: number;
  cost: number;
}

export interface WeeklySummary {
  weekStart: string;
  totalHours: number;
  projects: string[];
  commits: number;
  messages: number;
  sessions: number;
  cost: number;
  daysWorked: number;
}

export interface MonthlySummary {
  month: string;
  totalHours: number;
  projects: string[];
  commits: number;
  messages: number;
  sessions: number;
  cost: number;
  daysWorked: number;
}

export interface CodeStats {
  lines: number;
  files: number;
}

export interface ProjectSummary {
  project: string;
  totalHours: number;
  commits: number;
  messages: number;
  sessions: number;
  cost: number;
  daysWorked: number;
  firstActivity: string;
  lastActivity: string;
  codeStats?: CodeStats;
}

export interface Stats {
  totalProjects: number;
  totalSessions: number;
  totalCommits: number;
  totalMessages: number;
  totalHours: number;
  totalCost: number;
  firstActivity: string | null;
  lastActivity: string | null;
}

export interface WorkData {
  generatedAt: string;
  stats: Stats;
  sessions: WorkSession[];
  daily: DailySummary[];
  weekly: WeeklySummary[];
  monthly: MonthlySummary[];
  projects: ProjectSummary[];
}
