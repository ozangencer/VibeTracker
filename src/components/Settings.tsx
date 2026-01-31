import { useState, useEffect, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ArrowLeft, Plus, Trash2, Settings as SettingsIcon, Save, Loader2, FolderOpen, AlertCircle, ExternalLink, Info } from 'lucide-react';
import type { Config, ProjectFolder } from '@/types/config';

interface SettingsProps {
  config: Config;
  saving: boolean;
  onSave: (config: Config) => Promise<boolean>;
  onBack: () => void;
}

type DialogType = 'path-confirm' | 'browser-not-supported' | null;

export function Settings({ config, saving, onSave, onBack }: SettingsProps) {
  const [localConfig, setLocalConfig] = useState<Config>(config);
  const [newFolderPath, setNewFolderPath] = useState('');
  const [newFolderMode, setNewFolderMode] = useState<'single' | 'children'>('children');
  const [hasChanges, setHasChanges] = useState(false);

  // Dialog state
  const [dialogType, setDialogType] = useState<DialogType>(null);
  const [dialogPath, setDialogPath] = useState('');
  const [pendingPathTarget, setPendingPathTarget] = useState<'newFolder' | 'claudePath' | null>(null);

  useEffect(() => {
    setLocalConfig(config);
  }, [config]);

  useEffect(() => {
    setHasChanges(JSON.stringify(localConfig) !== JSON.stringify(config));
  }, [localConfig, config]);

  const addFolder = () => {
    if (!newFolderPath.trim()) return;

    const newFolder: ProjectFolder = {
      path: newFolderPath.trim(),
      mode: newFolderMode
    };

    setLocalConfig(prev => ({
      ...prev,
      projectFolders: [...prev.projectFolders, newFolder]
    }));

    setNewFolderPath('');
    setNewFolderMode('children');
  };

  const removeFolder = (index: number) => {
    setLocalConfig(prev => ({
      ...prev,
      projectFolders: prev.projectFolders.filter((_, i) => i !== index)
    }));
  };

  const updateFolderMode = (index: number, mode: 'single' | 'children') => {
    setLocalConfig(prev => ({
      ...prev,
      projectFolders: prev.projectFolders.map((folder, i) =>
        i === index ? { ...folder, mode } : folder
      )
    }));
  };

  const handleSave = async () => {
    const success = await onSave(localConfig);
    if (success) {
      setHasChanges(false);
    }
  };

  const handlePathConfirm = useCallback(() => {
    if (pendingPathTarget === 'newFolder') {
      setNewFolderPath(dialogPath);
    } else if (pendingPathTarget === 'claudePath') {
      setLocalConfig(prev => ({ ...prev, claudeProjectPath: dialogPath }));
    }
    setDialogType(null);
    setDialogPath('');
    setPendingPathTarget(null);
  }, [dialogPath, pendingPathTarget]);

  const handleDialogClose = () => {
    setDialogType(null);
    setDialogPath('');
    setPendingPathTarget(null);
  };

  const pickFolder = async (target: 'newFolder' | 'claudePath') => {
    // Check if the File System Access API is available
    if (!('showDirectoryPicker' in window)) {
      setDialogType('browser-not-supported');
      return;
    }

    try {
      const dirHandle = await (window as unknown as { showDirectoryPicker: () => Promise<FileSystemDirectoryHandle> }).showDirectoryPicker();

      // The File System Access API doesn't expose the full path for security reasons
      // Show dialog to let user verify/edit the path
      const name = dirHandle.name;
      setDialogPath(`/Users/ozangencer/${name}`);
      setPendingPathTarget(target);
      setDialogType('path-confirm');
    } catch (err) {
      // User cancelled or error occurred
      if ((err as Error).name !== 'AbortError') {
        console.error('Error picking folder:', err);
      }
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={onBack}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <SettingsIcon className="h-6 w-6" />
              <h1 className="text-2xl font-bold">Settings</h1>
            </div>
          </div>
          <Button onClick={handleSave} disabled={saving || !hasChanges}>
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-6 space-y-6 max-w-3xl">
        {/* Project Folders Section */}
        <Card>
          <CardHeader>
            <CardTitle>Project Folders</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {localConfig.projectFolders.map((folder, index) => (
              <div key={index} className="flex items-center gap-3 p-3 rounded-lg border bg-muted/30">
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-mono truncate" title={folder.path}>
                    {folder.path}
                  </p>
                </div>
                <Select
                  value={folder.mode}
                  onValueChange={(value: 'single' | 'children') => updateFolderMode(index, value)}
                >
                  <SelectTrigger className="w-[200px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="children">Each subfolder is a project</SelectItem>
                    <SelectItem value="single">Folder itself is a project</SelectItem>
                  </SelectContent>
                </Select>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => removeFolder(index)}
                  className="text-destructive hover:text-destructive hover:bg-destructive/10"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}

            <div className="flex items-center gap-3 pt-2">
              <div className="flex-1 flex gap-2">
                <Input
                  placeholder="/path/to/folder"
                  value={newFolderPath}
                  onChange={(e) => setNewFolderPath(e.target.value)}
                  className="flex-1 font-mono text-sm"
                  onKeyDown={(e) => e.key === 'Enter' && addFolder()}
                />
                <Button variant="outline" size="icon" onClick={() => pickFolder('newFolder')} title="Browse for folder">
                  <FolderOpen className="h-4 w-4" />
                </Button>
              </div>
              <Select
                value={newFolderMode}
                onValueChange={(value: 'single' | 'children') => setNewFolderMode(value)}
              >
                <SelectTrigger className="w-[200px]">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="children">Each subfolder is a project</SelectItem>
                  <SelectItem value="single">Folder itself is a project</SelectItem>
                </SelectContent>
              </Select>
              <Button onClick={addFolder} disabled={!newFolderPath.trim()}>
                <Plus className="h-4 w-4" />
                Add
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Claude Settings Section */}
        <Card>
          <CardHeader>
            <CardTitle>Claude Settings</CardTitle>
            <p className="text-sm text-muted-foreground">
              Configure where Claude Code stores its session data
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Claude Projects Path
              </label>
              <div className="flex gap-2">
                <Input
                  value={localConfig.claudeProjectPath}
                  onChange={(e) => setLocalConfig(prev => ({ ...prev, claudeProjectPath: e.target.value }))}
                  className="flex-1 font-mono text-sm"
                  placeholder="~/.claude/projects"
                />
                <Button variant="outline" size="icon" onClick={() => pickFolder('claudePath')} title="Browse for folder">
                  <FolderOpen className="h-4 w-4" />
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Path where Claude Code stores session data
              </p>
            </div>

            {/* Help Section */}
            <div className="p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 text-blue-500 shrink-0" />
                <div className="text-xs space-y-2">
                  <p className="font-medium">Where is Claude Code data stored?</p>
                  <p className="text-muted-foreground">
                    Claude Code stores session data in:
                  </p>
                  <code className="block bg-background px-2 py-1 rounded text-[11px] font-mono">
                    ~/.claude/projects
                  </code>
                  <p className="text-muted-foreground">
                    To verify, run in terminal:
                  </p>
                  <code className="block bg-background px-2 py-1 rounded text-[11px] font-mono">
                    ls ~/.claude/projects
                  </code>
                  <p className="text-muted-foreground">
                    You should see folders named like <code className="text-[10px]">-Users-username-projectname</code>
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Author Filter Section */}
        <Card>
          <CardHeader>
            <CardTitle>Author Filter</CardTitle>
            <p className="text-sm text-muted-foreground">
              Only commits from this author will be counted in your statistics
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Email
              </label>
              <Input
                value={localConfig.authorEmail}
                onChange={(e) => setLocalConfig(prev => ({ ...prev, authorEmail: e.target.value }))}
                placeholder="your@email.com"
              />
              <p className="text-xs text-muted-foreground mt-1">
                The email address used in your git commits
              </p>
            </div>
            <div>
              <label className="block text-sm font-medium mb-2">
                Name
              </label>
              <Input
                value={localConfig.authorName}
                onChange={(e) => setLocalConfig(prev => ({ ...prev, authorName: e.target.value }))}
                placeholder="yourname"
              />
              <p className="text-xs text-muted-foreground mt-1">
                Your git username (also matches commits)
              </p>
            </div>

            {/* Help Section */}
            <div className="mt-4 p-3 rounded-lg bg-muted/50 border">
              <div className="flex items-start gap-2">
                <Info className="h-4 w-4 mt-0.5 text-blue-500 shrink-0" />
                <div className="text-xs space-y-2">
                  <p className="font-medium">How to find your git email?</p>
                  <p className="text-muted-foreground">
                    Run this command in terminal:
                  </p>
                  <code className="block bg-background px-2 py-1 rounded text-[11px] font-mono">
                    git config --global user.email
                  </code>
                  <p className="text-muted-foreground mt-2">
                    If you use GitHub's private email, find it at:
                  </p>
                  <a
                    href="https://github.com/settings/emails"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-blue-500 hover:underline"
                  >
                    GitHub Email Settings
                    <ExternalLink className="h-3 w-3" />
                  </a>
                  <p className="text-muted-foreground">
                    Look for the email ending with <code className="text-[10px]">@users.noreply.github.com</code>
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {hasChanges && (
          <p className="text-sm text-amber-500 text-center">
            You have unsaved changes
          </p>
        )}
      </main>

      {/* Path Confirmation Dialog */}
      <Dialog open={dialogType === 'path-confirm'} onOpenChange={(open) => !open && handleDialogClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5" />
              Confirm Folder Path
            </DialogTitle>
            <DialogDescription>
              For security reasons, browsers don't provide the full path. Please verify or edit the path below.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Input
              value={dialogPath}
              onChange={(e) => setDialogPath(e.target.value)}
              className="font-mono text-sm"
              placeholder="/path/to/folder"
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && handlePathConfirm()}
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleDialogClose}>
              Cancel
            </Button>
            <Button onClick={handlePathConfirm} disabled={!dialogPath.trim()}>
              Confirm
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Browser Not Supported Dialog */}
      <Dialog open={dialogType === 'browser-not-supported'} onOpenChange={(open) => !open && handleDialogClose()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-amber-500">
              <AlertCircle className="h-5 w-5" />
              Browser Not Supported
            </DialogTitle>
            <DialogDescription>
              The folder picker requires the File System Access API, which is only available in Chrome and Edge browsers.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4 text-sm text-muted-foreground">
            Please enter the folder path manually, or use Chrome/Edge for folder browsing support.
          </div>
          <DialogFooter>
            <Button onClick={handleDialogClose}>
              OK
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
