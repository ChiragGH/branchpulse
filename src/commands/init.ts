import { join } from 'node:path';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import pc from 'picocolors';

export interface InitOptions {
  team?: boolean;
}

export function initCommand(options: InitOptions) {
  const cwd = process.cwd();
  const localDir = join(cwd, '.git', 'branchpulse');

  if (!existsSync(localDir)) {
    try {
      mkdirSync(localDir, { recursive: true });
      console.log(pc.green('Created .git/branchpulse/ directory.'));
    } catch {
      console.error(pc.red('Failed to create .git/branchpulse/. Are you in a git repository?'));
      process.exit(1);
    }
  }

  if (options.team) {
    const teamFile = join(cwd, '.branchpulse.json');
    if (!existsSync(teamFile)) {
      writeFileSync(
        teamFile,
        JSON.stringify(
          { version: 1, config: { staleDays: 14, defaultBranch: 'main' }, branches: {} },
          null,
          2,
        ),
        'utf8',
      );
      console.log(pc.green('Created .branchpulse.json for team mode. Please commit this file!'));
    } else {
      console.log(pc.yellow('.branchpulse.json already exists.'));
    }
  }

  const hooksDir = join(cwd, '.git', 'hooks');
  if (!existsSync(hooksDir)) {
    try {
      mkdirSync(hooksDir, { recursive: true });
    } catch {
      // Ignore
    }
  }

  const hookPath = join(hooksDir, 'post-checkout');
  const safeNodeScript = `#!/usr/bin/env node
const { execSync } = require('child_process');
try {
  execSync('npx --no-install branchpulse hook-banner', { stdio: 'inherit' });
} catch (e) {
  try {
    execSync('branchpulse hook-banner', { stdio: 'inherit' });
  } catch (e2) {
    // Ignore errors if branchpulse is not available
  }
}
`;

  if (existsSync(hookPath)) {
    const content = readFileSync(hookPath, 'utf8');
    if (content.includes('branchpulse hook-banner')) {
      console.log(pc.dim('post-checkout hook already installed.'));
    } else {
      console.log(pc.yellow('\nWARNING: A post-checkout hook already exists.'));
      console.log(`Please manually append the following to ${hookPath} to enable BranchPulse:\n`);
      console.log(safeNodeScript);
    }
  } else {
    try {
      writeFileSync(hookPath, safeNodeScript, { mode: 0o755 });
      console.log(pc.green('Installed post-checkout hook.'));
    } catch (e: any) {
      console.error(pc.red(`Failed to install hook: ${e.message}`));
    }
  }
}
