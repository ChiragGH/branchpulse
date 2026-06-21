import { execFileSync } from 'node:child_process';

export interface BranchInfo {
  name: string;
  isCurrent: boolean;
  lastCommitDate: Date;
  upstream: string | null;
  aheadOfDefault: number;
  behindDefault: number;
}

export function runGitCommand(args: string[], cwd?: string): string {
  try {
    return execFileSync('git', args, {
      encoding: 'utf8',
      cwd,
      stdio: ['pipe', 'pipe', 'pipe'],
    }).trim();
  } catch (error: any) {
    if (error.status !== 0) {
      // In tests or edge cases, git might fail. We want to know why.
      const stderr = error.stderr ? error.stderr.toString().trim() : '';
      throw new Error(`Git command failed: git ${args.join(' ')}\n${stderr}`);
    }
    throw error;
  }
}

export function getCurrentBranch(cwd?: string): string {
  try {
    return runGitCommand(['branch', '--show-current'], cwd);
  } catch {
    return '';
  }
}

export function getDefaultBranch(cwd?: string): string {
  try {
    const ref = runGitCommand(['symbolic-ref', 'refs/remotes/origin/HEAD'], cwd);
    return ref.replace('refs/remotes/origin/', '').trim();
  } catch {
    // Fall back to local main/master if symbolic-ref fails
    try {
      const branches = runGitCommand(['branch', '--format=%(refname:short)'], cwd).split('\n');
      if (branches.includes('main')) return 'main';
      if (branches.includes('master')) return 'master';
    } catch {}
    return 'main';
  }
}

export function getAheadBehind(
  branch: string,
  defaultBranch: string,
  cwd?: string,
): { ahead: number; behind: number } {
  try {
    // --left-right: < means default branch (behind), > means branch (ahead)
    const output = runGitCommand(
      ['rev-list', '--left-right', '--count', `${defaultBranch}...${branch}`],
      cwd,
    );
    const parts = output.split('\t').map((p) => Number.parseInt(p.trim(), 10));
    if (parts.length === 2 && !Number.isNaN(parts[0]) && !Number.isNaN(parts[1])) {
      return { behind: parts[0], ahead: parts[1] };
    }
  } catch {
    // If the branch or defaultBranch doesn't exist (or no commits), just return 0
  }
  return { ahead: 0, behind: 0 };
}

export function listBranches(cwd?: string): BranchInfo[] {
  const format = '%(refname:short)|%(committerdate:iso8601)|%(upstream:short)';
  let output = '';
  try {
    output = runGitCommand(['for-each-ref', '--format', format, 'refs/heads/'], cwd);
  } catch {
    return [];
  }

  if (!output) {
    return [];
  }

  const currentBranch = getCurrentBranch(cwd);
  const defaultBranch = getDefaultBranch(cwd);

  return output.split('\n').map((line) => {
    const [name, dateStr, upstream] = line.split('|');
    const branchName = name.trim();
    const { ahead, behind } =
      branchName === defaultBranch
        ? { ahead: 0, behind: 0 }
        : getAheadBehind(branchName, defaultBranch, cwd);

    return {
      name: branchName,
      isCurrent: branchName === currentBranch,
      lastCommitDate: new Date(dateStr.trim()),
      upstream: upstream.trim() || null,
      aheadOfDefault: ahead,
      behindDefault: behind,
    };
  });
}

export function isFullyMerged(branch: string, defaultBranch: string, cwd?: string): boolean {
  try {
    runGitCommand(['merge-base', '--is-ancestor', branch, defaultBranch], cwd);
    return true;
  } catch (error: any) {
    // Git exit code 1 means not an ancestor
    if (error.message && error.message.includes('not a valid commit name')) {
      return false;
    }
    return false;
  }
}
