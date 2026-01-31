#!/usr/bin/env node

import { execSync } from 'child_process';
import { readdirSync, statSync, existsSync, writeFileSync, readFileSync } from 'fs';
import { join, basename, extname } from 'path';

const OUTPUT_PATH = join(import.meta.dirname, '..', 'public', 'data', 'work-sessions.json');
const CONFIG_PATH = join(import.meta.dirname, '..', 'public', 'config.json');

// Load configuration
function loadConfig() {
  const defaultConfig = {
    projectFolders: [{ path: '/Users/ozangencer/vibecode', mode: 'children' }],
    claudeProjectPath: '/Users/ozangencer/.claude/projects',
    authorEmail: '117580359+ozangencer@users.noreply.github.com',
    authorName: 'ozangencer'
  };

  try {
    if (existsSync(CONFIG_PATH)) {
      const configData = JSON.parse(readFileSync(CONFIG_PATH, 'utf-8'));
      return { ...defaultConfig, ...configData };
    }
  } catch (err) {
    console.error('Error loading config, using defaults:', err.message);
  }
  return defaultConfig;
}

const config = loadConfig();
const CLAUDE_PROJECTS_PATH = config.claudeProjectPath;
const AUTHOR_EMAIL = config.authorEmail;
const AUTHOR_NAME = config.authorName;

// Configuration
const MIN_SESSION_MINUTES = 5;
const MAX_SESSION_HOURS = 4; // Cap session duration - no one works 55 hours straight!

// Claude pricing per 1M tokens (USD)
const PRICING = {
  'claude-opus-4-5-20251101': { input: 15, output: 75, cacheWrite: 18.75, cacheRead: 1.5 },
  'claude-sonnet-4-20250514': { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3 },
  'claude-3-5-sonnet-20241022': { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3 },
  'default': { input: 3, output: 15, cacheWrite: 3.75, cacheRead: 0.3 }
};

function getGitReposFromFolder(folderConfig) {
  const repos = [];
  const { path: basePath, mode } = folderConfig;

  try {
    if (!existsSync(basePath)) {
      console.warn(`⚠️  Path does not exist: ${basePath}`);
      return repos;
    }

    if (mode === 'single') {
      // Treat the folder itself as a single project
      if (existsSync(join(basePath, '.git'))) {
        repos.push({ name: basename(basePath), path: basePath });
      } else {
        console.warn(`⚠️  ${basePath} is not a git repository`);
      }
    } else {
      // mode === 'children': each subfolder is a separate project
      const items = readdirSync(basePath);
      for (const item of items) {
        const fullPath = join(basePath, item);
        try {
          const stat = statSync(fullPath);
          if (stat.isDirectory() && existsSync(join(fullPath, '.git'))) {
            repos.push({ name: item, path: fullPath });
          }
        } catch {
          // Skip inaccessible directories
        }
      }
    }
  } catch (err) {
    console.error(`Error reading directory ${basePath}:`, err.message);
  }
  return repos;
}

function getAllGitRepos() {
  const allRepos = [];
  const seenPaths = new Set();

  for (const folder of config.projectFolders) {
    const repos = getGitReposFromFolder(folder);
    for (const repo of repos) {
      // Avoid duplicate repos if paths overlap
      if (!seenPaths.has(repo.path)) {
        seenPaths.add(repo.path);
        allRepos.push(repo);
      }
    }
  }

  return allRepos;
}

// Code file extensions to count (excluding config/data files)
const CODE_EXTENSIONS = new Set([
  '.js', '.jsx', '.ts', '.tsx', '.mjs', '.cjs',
  '.py', '.pyw',
  '.go',
  '.rs',
  '.java', '.kt', '.kts',
  '.c', '.cpp', '.cc', '.cxx', '.h', '.hpp',
  '.cs',
  '.rb',
  '.php',
  '.swift',
  '.scala',
  '.vue', '.svelte',
  '.html', '.css', '.scss', '.sass', '.less',
  '.sql',
  '.sh', '.bash', '.zsh',
  '.r', '.R',
  '.lua',
  '.ex', '.exs',
  '.clj', '.cljs',
  '.hs',
  '.ml', '.mli',
  '.elm',
  '.dart',
  '.nim',
  '.zig',
  '.v',
  '.sol'
  // Excluded: .json, .yaml, .yml, .toml (config/data files, not code)
]);

// Files to skip (lock files, generated files)
const SKIP_FILES = new Set([
  'package-lock.json',
  'yarn.lock',
  'pnpm-lock.yaml',
  'composer.lock',
  'Gemfile.lock',
  'Cargo.lock',
  'poetry.lock',
  'Pipfile.lock'
]);

// Directories to skip
const SKIP_DIRS = new Set([
  'node_modules', '.git', 'dist', 'build', '.next', '.nuxt',
  'vendor', '__pycache__', '.venv', 'venv', 'env',
  'target', 'out', 'bin', 'obj',
  '.idea', '.vscode', '.cache',
  'coverage', '.nyc_output',
  'tmp', 'temp', 'logs',
  '.worktrees', 'worktrees',  // git worktrees (duplicates)
  'backups', 'backup',        // backup folders
  '.claude'                   // claude settings
]);

function getCodeStats(repoPath) {
  let totalLines = 0;
  let totalFiles = 0;

  function walkDir(dir) {
    try {
      const items = readdirSync(dir);
      for (const item of items) {
        // Skip directories
        if (SKIP_DIRS.has(item)) continue;
        // Skip specific files
        if (SKIP_FILES.has(item)) continue;

        const fullPath = join(dir, item);
        try {
          const stat = statSync(fullPath);

          if (stat.isDirectory()) {
            walkDir(fullPath);
          } else if (stat.isFile()) {
            const ext = extname(item).toLowerCase();
            if (CODE_EXTENSIONS.has(ext)) {
              totalFiles++;
              try {
                const content = readFileSync(fullPath, 'utf-8');
                const lines = content.split('\n').length;
                totalLines += lines;
              } catch {
                // Skip files that can't be read
              }
            }
          }
        } catch {
          // Skip inaccessible items
        }
      }
    } catch {
      // Skip inaccessible directories
    }
  }

  walkDir(repoPath);

  return { lines: totalLines, files: totalFiles };
}

function getGitCommits(repoPath) {
  try {
    const log = execSync(
      `git log --all --format="%H|%ai|%s" --date=iso --author="${AUTHOR_EMAIL}" --author="${AUTHOR_NAME}"`,
      { cwd: repoPath, encoding: 'utf-8', maxBuffer: 50 * 1024 * 1024 }
    );
    return log.trim().split('\n').filter(Boolean).map(line => {
      const [hash, datetime, ...messageParts] = line.split('|');
      return {
        hash,
        datetime: new Date(datetime),
        message: messageParts.join('|')
      };
    });
  } catch {
    return [];
  }
}

function parseJsonlFile(filePath) {
  try {
    const content = readFileSync(filePath, 'utf-8');
    const lines = content.trim().split('\n');

    let firstTimestamp = null;
    let lastTimestamp = null;
    let messageCount = 0;
    let isSidechain = false;

    for (const line of lines) {
      try {
        const data = JSON.parse(line);

        // Check for sidechain
        if (data.type === 'summary' && data.isSidechain) {
          isSidechain = true;
        }

        // Count user messages
        if (data.type === 'user') {
          messageCount++;
        }

        // Track timestamps
        if (data.timestamp) {
          const ts = new Date(data.timestamp);
          if (!firstTimestamp || ts < firstTimestamp) {
            firstTimestamp = ts;
          }
          if (!lastTimestamp || ts > lastTimestamp) {
            lastTimestamp = ts;
          }
        }
      } catch {
        // Skip invalid JSON lines
      }
    }

    return {
      firstTimestamp,
      lastTimestamp,
      messageCount,
      isSidechain
    };
  } catch {
    return null;
  }
}

function getClaudeSessions(projectPath) {
  const claudeFolderName = `-${projectPath.replace(/\//g, '-').substring(1)}`;
  const claudeFolder = join(CLAUDE_PROJECTS_PATH, claudeFolderName);

  if (!existsSync(claudeFolder)) {
    return [];
  }

  try {
    const files = readdirSync(claudeFolder);
    const sessions = [];

    for (const file of files) {
      if (!file.endsWith('.jsonl')) continue;

      const fullPath = join(claudeFolder, file);
      const parsed = parseJsonlFile(fullPath);

      if (parsed && parsed.firstTimestamp && parsed.lastTimestamp) {
        sessions.push({
          sessionId: file.replace('.jsonl', ''),
          fullPath,
          created: parsed.firstTimestamp.toISOString(),
          modified: parsed.lastTimestamp.toISOString(),
          messageCount: parsed.messageCount,
          isSidechain: parsed.isSidechain
        });
      }
    }

    return sessions;
  } catch {
    return [];
  }
}

function getSessionTokenUsage(sessionFilePath) {
  if (!existsSync(sessionFilePath)) {
    return { inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, cost: 0 };
  }

  try {
    const content = readFileSync(sessionFilePath, 'utf-8');
    const lines = content.trim().split('\n');

    let inputTokens = 0;
    let outputTokens = 0;
    let cacheWriteTokens = 0;
    let cacheReadTokens = 0;
    let model = 'default';

    for (const line of lines) {
      try {
        const data = JSON.parse(line);
        if (data.type === 'assistant' && data.message?.usage) {
          const usage = data.message.usage;
          inputTokens += usage.input_tokens || 0;
          outputTokens += usage.output_tokens || 0;
          cacheWriteTokens += usage.cache_creation_input_tokens || 0;
          cacheReadTokens += usage.cache_read_input_tokens || 0;

          if (data.message.model) {
            model = data.message.model;
          }
        }
      } catch {
        // Skip invalid JSON lines
      }
    }

    // Calculate cost
    const pricing = PRICING[model] || PRICING.default;
    const cost = (
      (inputTokens * pricing.input / 1_000_000) +
      (outputTokens * pricing.output / 1_000_000) +
      (cacheWriteTokens * pricing.cacheWrite / 1_000_000) +
      (cacheReadTokens * pricing.cacheRead / 1_000_000)
    );

    return {
      inputTokens,
      outputTokens,
      cacheWriteTokens,
      cacheReadTokens,
      cost: Math.round(cost * 100) / 100
    };
  } catch {
    return { inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, cost: 0 };
  }
}

// Merge overlapping time intervals and return total minutes
function mergeTimeIntervals(intervals) {
  if (intervals.length === 0) return { totalMinutes: 0, mergedIntervals: [] };

  // Sort by start time
  const sorted = [...intervals].sort((a, b) => a.start - b.start);
  const merged = [sorted[0]];

  for (let i = 1; i < sorted.length; i++) {
    const current = sorted[i];
    const last = merged[merged.length - 1];

    if (current.start <= last.end) {
      // Overlapping - extend the end if needed
      last.end = Math.max(last.end, current.end);
    } else {
      // No overlap - add new interval
      merged.push(current);
    }
  }

  const totalMinutes = merged.reduce((sum, interval) => {
    return sum + (interval.end - interval.start) / (1000 * 60);
  }, 0);

  return { totalMinutes, mergedIntervals: merged };
}

function processProject(repo) {
  const commits = getGitCommits(repo.path);
  const claudeSessions = getClaudeSessions(repo.path);

  // Collect all session intervals with metadata and token usage
  const sessionIntervals = [];
  let totalTokenUsage = { inputTokens: 0, outputTokens: 0, cacheWriteTokens: 0, cacheReadTokens: 0, cost: 0 };

  for (const session of claudeSessions) {
    if (session.isSidechain) continue;

    const created = new Date(session.created);
    const modified = new Date(session.modified);
    const minDurationMs = MIN_SESSION_MINUTES * 60 * 1000;
    const maxDurationMs = MAX_SESSION_HOURS * 60 * 60 * 1000;

    // Cap the session duration
    const actualEnd = modified.getTime();
    const cappedEnd = Math.min(actualEnd, created.getTime() + maxDurationMs);
    const finalEnd = Math.max(cappedEnd, created.getTime() + minDurationMs);

    // Get token usage for this session
    const tokenUsage = getSessionTokenUsage(session.fullPath);
    totalTokenUsage.inputTokens += tokenUsage.inputTokens;
    totalTokenUsage.outputTokens += tokenUsage.outputTokens;
    totalTokenUsage.cacheWriteTokens += tokenUsage.cacheWriteTokens;
    totalTokenUsage.cacheReadTokens += tokenUsage.cacheReadTokens;
    totalTokenUsage.cost += tokenUsage.cost;

    sessionIntervals.push({
      start: created.getTime(),
      end: finalEnd,
      date: created.toISOString().split('T')[0],
      messageCount: session.messageCount,
      project: repo.name,
      cost: tokenUsage.cost
    });
  }

  // Group by date
  const byDate = {};
  for (const interval of sessionIntervals) {
    if (!byDate[interval.date]) {
      byDate[interval.date] = { intervals: [], messages: 0, cost: 0 };
    }
    byDate[interval.date].intervals.push(interval);
    byDate[interval.date].messages += interval.messageCount;
    byDate[interval.date].cost += interval.cost;
  }

  // Group commits by date
  const commitsByDate = {};
  for (const commit of commits) {
    const date = commit.datetime.toISOString().split('T')[0];
    if (!commitsByDate[date]) {
      commitsByDate[date] = [];
    }
    commitsByDate[date].push(commit);
  }

  // Merge dates from both sources
  const allDates = new Set([...Object.keys(byDate), ...Object.keys(commitsByDate)]);

  const workSessions = [];
  for (const date of allDates) {
    const dayData = byDate[date] || { intervals: [], messages: 0, cost: 0 };
    const dayCommits = commitsByDate[date] || [];

    let hours = 0;
    let firstTime = null;
    let lastTime = null;

    if (dayData.intervals.length > 0) {
      // Use actual session intervals (will be merged globally later)
      const { totalMinutes } = mergeTimeIntervals(dayData.intervals);
      hours = totalMinutes / 60;

      const sorted = dayData.intervals.sort((a, b) => a.start - b.start);
      firstTime = new Date(sorted[0].start);
      lastTime = new Date(Math.max(...sorted.map(i => i.end)));
    } else if (dayCommits.length > 0) {
      dayCommits.sort((a, b) => a.datetime - b.datetime);
      firstTime = dayCommits[0].datetime;
      lastTime = dayCommits[dayCommits.length - 1].datetime;
      hours = dayCommits.length * 0.5;
    }

    if (hours > 0 || dayCommits.length > 0) {
      workSessions.push({
        date,
        project: repo.name,
        commits: dayCommits.length,
        messages: dayData.messages,
        sessions: dayData.intervals.length,
        estimatedHours: Math.round(hours * 100) / 100,
        cost: Math.round(dayData.cost * 100) / 100,
        firstActivity: firstTime?.toISOString() || null,
        lastActivity: lastTime?.toISOString() || null,
        // Store raw intervals for global merging
        _intervals: dayData.intervals
      });
    }
  }

  return {
    commits: commits.length,
    sessions: claudeSessions.filter(s => !s.isSidechain).length,
    workSessions,
    tokenUsage: {
      inputTokens: totalTokenUsage.inputTokens,
      outputTokens: totalTokenUsage.outputTokens,
      cost: Math.round(totalTokenUsage.cost * 100) / 100
    }
  };
}

function generateDailySummaries(sessions, allIntervalsByDate) {
  const byDate = {};

  for (const session of sessions) {
    if (!byDate[session.date]) {
      byDate[session.date] = {
        date: session.date,
        totalHours: 0,
        projects: new Set(),
        commits: 0,
        messages: 0,
        sessions: 0,
        cost: 0
      };
    }
    byDate[session.date].projects.add(session.project);
    byDate[session.date].commits += session.commits;
    byDate[session.date].messages += session.messages;
    byDate[session.date].sessions += session.sessions;
    byDate[session.date].cost += session.cost || 0;
  }

  // Calculate normalized hours using merged intervals
  for (const [date, intervals] of Object.entries(allIntervalsByDate)) {
    if (byDate[date] && intervals.length > 0) {
      const { totalMinutes } = mergeTimeIntervals(intervals);
      byDate[date].totalHours = Math.round(totalMinutes / 60 * 100) / 100;
    }
  }

  // For dates with only commits (no Claude sessions), sum the estimated hours
  for (const session of sessions) {
    if (!allIntervalsByDate[session.date] || allIntervalsByDate[session.date].length === 0) {
      byDate[session.date].totalHours += session.estimatedHours;
    }
  }

  return Object.values(byDate)
    .map(d => ({
      ...d,
      totalHours: Math.round(d.totalHours * 100) / 100,
      cost: Math.round(d.cost * 100) / 100,
      projects: Array.from(d.projects)
    }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

function generateWeeklySummaries(dailySummaries) {
  const byWeek = {};

  for (const day of dailySummaries) {
    const date = new Date(day.date);
    const weekStart = new Date(date);
    weekStart.setDate(date.getDate() - date.getDay());
    const weekKey = weekStart.toISOString().split('T')[0];

    if (!byWeek[weekKey]) {
      byWeek[weekKey] = {
        weekStart: weekKey,
        totalHours: 0,
        projects: new Set(),
        commits: 0,
        messages: 0,
        sessions: 0,
        cost: 0,
        daysWorked: 0
      };
    }
    byWeek[weekKey].totalHours += day.totalHours;
    day.projects.forEach(p => byWeek[weekKey].projects.add(p));
    byWeek[weekKey].commits += day.commits;
    byWeek[weekKey].messages += day.messages;
    byWeek[weekKey].sessions += day.sessions;
    byWeek[weekKey].cost += day.cost || 0;
    byWeek[weekKey].daysWorked++;
  }

  return Object.values(byWeek)
    .map(w => ({
      ...w,
      totalHours: Math.round(w.totalHours * 100) / 100,
      cost: Math.round(w.cost * 100) / 100,
      projects: Array.from(w.projects)
    }))
    .sort((a, b) => a.weekStart.localeCompare(b.weekStart));
}

function generateMonthlySummaries(dailySummaries) {
  const byMonth = {};

  for (const day of dailySummaries) {
    const monthKey = day.date.substring(0, 7);

    if (!byMonth[monthKey]) {
      byMonth[monthKey] = {
        month: monthKey,
        totalHours: 0,
        projects: new Set(),
        commits: 0,
        messages: 0,
        sessions: 0,
        cost: 0,
        daysWorked: 0
      };
    }
    byMonth[monthKey].totalHours += day.totalHours;
    day.projects.forEach(p => byMonth[monthKey].projects.add(p));
    byMonth[monthKey].commits += day.commits;
    byMonth[monthKey].messages += day.messages;
    byMonth[monthKey].sessions += day.sessions;
    byMonth[monthKey].cost += day.cost || 0;
    byMonth[monthKey].daysWorked++;
  }

  return Object.values(byMonth)
    .map(m => ({
      ...m,
      totalHours: Math.round(m.totalHours * 100) / 100,
      cost: Math.round(m.cost * 100) / 100,
      projects: Array.from(m.projects)
    }))
    .sort((a, b) => a.month.localeCompare(b.month));
}

function generateProjectSummaries(sessions, codeStats = {}) {
  const byProject = {};

  for (const session of sessions) {
    if (!byProject[session.project]) {
      byProject[session.project] = {
        project: session.project,
        totalHours: 0,
        commits: 0,
        messages: 0,
        sessions: 0,
        cost: 0,
        daysWorked: 0,
        firstActivity: session.date,
        lastActivity: session.date
      };
    }
    byProject[session.project].totalHours += session.estimatedHours;
    byProject[session.project].commits += session.commits;
    byProject[session.project].messages += session.messages;
    byProject[session.project].sessions += session.sessions;
    byProject[session.project].cost += session.cost || 0;
    byProject[session.project].daysWorked++;
    if (session.date < byProject[session.project].firstActivity) {
      byProject[session.project].firstActivity = session.date;
    }
    if (session.date > byProject[session.project].lastActivity) {
      byProject[session.project].lastActivity = session.date;
    }
  }

  return Object.values(byProject)
    .map(p => ({
      ...p,
      totalHours: Math.round(p.totalHours * 100) / 100,
      cost: Math.round(p.cost * 100) / 100,
      codeStats: codeStats[p.project] || { lines: 0, files: 0 }
    }))
    .sort((a, b) => b.totalHours - a.totalHours);
}

async function main() {
  console.log('🔍 Scanning for git repositories...');
  console.log(`📂 Configured folders: ${config.projectFolders.length}`);
  for (const folder of config.projectFolders) {
    console.log(`   └─ ${folder.path} (${folder.mode})`);
  }

  const repos = getAllGitRepos();
  console.log(`📁 Found ${repos.length} repositories`);

  const allSessions = [];
  const allIntervalsByDate = {}; // For global overlap detection
  const projectCodeStats = {}; // Store code stats per project
  let totalCommits = 0;
  let totalClaudeSessions = 0;
  let totalCost = 0;
  let activeProjects = 0;

  for (const repo of repos) {
    console.log(`📊 Processing ${repo.name}...`);
    const result = processProject(repo);

    // Get code stats for this project
    const codeStats = getCodeStats(repo.path);
    projectCodeStats[repo.name] = codeStats;

    if (result.workSessions.length === 0) {
      console.log(`   └─ No activity, skipping (${codeStats.lines.toLocaleString()} lines, ${codeStats.files} files)`);
      continue;
    }

    // Collect intervals for global merging
    for (const session of result.workSessions) {
      if (session._intervals && session._intervals.length > 0) {
        if (!allIntervalsByDate[session.date]) {
          allIntervalsByDate[session.date] = [];
        }
        allIntervalsByDate[session.date].push(...session._intervals);
      }
      // Remove internal field before storing
      delete session._intervals;
    }

    allSessions.push(...result.workSessions);
    totalCommits += result.commits;
    totalClaudeSessions += result.sessions;
    totalCost += result.tokenUsage?.cost || 0;
    activeProjects++;
    console.log(`   └─ ${result.commits} commits, ${result.sessions} Claude sessions, $${result.tokenUsage?.cost?.toFixed(2) || '0.00'}, ${codeStats.lines.toLocaleString()} lines, ${codeStats.files} files`);
  }

  console.log('\n📈 Generating summaries...');

  const dailySummaries = generateDailySummaries(allSessions, allIntervalsByDate);
  const weeklySummaries = generateWeeklySummaries(dailySummaries);
  const monthlySummaries = generateMonthlySummaries(dailySummaries);
  const projectSummaries = generateProjectSummaries(allSessions, projectCodeStats);

  // Calculate total hours from daily summaries (already normalized)
  const totalHours = Math.round(dailySummaries.reduce((sum, d) => sum + d.totalHours, 0) * 100) / 100;
  const totalMessages = allSessions.reduce((sum, s) => sum + s.messages, 0);

  const data = {
    generatedAt: new Date().toISOString(),
    stats: {
      totalProjects: activeProjects,
      totalSessions: totalClaudeSessions,
      totalCommits,
      totalMessages,
      totalHours,
      totalCost: Math.round(totalCost * 100) / 100,
      firstActivity: dailySummaries[0]?.date || null,
      lastActivity: dailySummaries[dailySummaries.length - 1]?.date || null
    },
    sessions: allSessions.sort((a, b) => b.date.localeCompare(a.date)),
    daily: dailySummaries,
    weekly: weeklySummaries,
    monthly: monthlySummaries,
    projects: projectSummaries
  };

  writeFileSync(OUTPUT_PATH, JSON.stringify(data, null, 2));
  console.log(`\n✅ Data saved to ${OUTPUT_PATH}`);
  console.log(`\n📊 Summary:`);
  console.log(`   Total Hours: ${data.stats.totalHours} (normalized for overlaps)`);
  console.log(`   Total Cost: $${data.stats.totalCost}`);
  console.log(`   Total Claude Sessions: ${data.stats.totalSessions}`);
  console.log(`   Total Messages: ${data.stats.totalMessages}`);
  console.log(`   Total Commits: ${data.stats.totalCommits}`);
  console.log(`   Total Projects: ${data.stats.totalProjects}`);
  console.log(`   Date Range: ${data.stats.firstActivity} to ${data.stats.lastActivity}`);
}

main().catch(console.error);
