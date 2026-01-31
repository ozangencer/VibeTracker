export interface ProjectFolder {
  path: string;
  mode: 'single' | 'children';
}

export interface Config {
  projectFolders: ProjectFolder[];
  claudeProjectPath: string;
  authorEmail: string;
  authorName: string;
}

export const defaultConfig: Config = {
  projectFolders: [
    { path: '/Users/ozangencer/vibecode', mode: 'children' }
  ],
  claudeProjectPath: '/Users/ozangencer/.claude/projects',
  authorEmail: '117580359+ozangencer@users.noreply.github.com',
  authorName: 'ozangencer'
};
