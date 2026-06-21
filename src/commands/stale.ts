import pc from 'picocolors';
import { listBranches, getDefaultBranch, getCurrentBranch } from '../git.js';
import { readState } from '../storage.js';
import { formatRelativeTime } from '../utils/format.js';

export interface StaleOptions {
  days?: string;
  json?: boolean;
}

export function staleCommand(options: StaleOptions) {
  const cwd = process.cwd();
  const state = readState(cwd);

  const staleDays = options.days ? parseInt(options.days, 10) : state.config.staleDays || 14;
  const staleMs = staleDays * 24 * 60 * 60 * 1000;
  const now = Date.now();

  const defaultBranch = getDefaultBranch(cwd);
  const currentBranch = getCurrentBranch(cwd);

  const branches = listBranches(cwd).filter((b) => {
    if (b.name === defaultBranch || b.name === currentBranch) return false;
    const ageMs = now - b.lastCommitDate.getTime();
    return ageMs > staleMs;
  });

  if (options.json) {
    console.log(JSON.stringify(branches, null, 2));
    return;
  }

  if (branches.length === 0) {
    console.log(pc.dim(`No stale branches found (older than ${staleDays} days).`));
    return;
  }

  console.log(`Stale branches (no commits in >${staleDays} days):`);
  for (const b of branches) {
    console.log(`  ${pc.bold(b.name)} ${pc.dim(`(${formatRelativeTime(b.lastCommitDate)})`)}`);
  }
}
