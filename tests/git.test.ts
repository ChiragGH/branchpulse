import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { getCurrentBranch, getDefaultBranch, isFullyMerged, listBranches } from '../src/git.js';

describe('git module', () => {
  let tmpRepo: string;

  beforeEach(async () => {
    tmpRepo = await mkdtemp(join(tmpdir(), 'branchpulse-test-'));
    // Initialize git repo
    execFileSync('git', ['init'], { cwd: tmpRepo });
    // Configure user for commits
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: tmpRepo });
    execFileSync('git', ['config', 'user.name', 'Test User'], { cwd: tmpRepo });
  });

  afterEach(async () => {
    await rm(tmpRepo, { recursive: true, force: true });
  });

  it('detects current branch on empty repo', () => {
    const branch = getCurrentBranch(tmpRepo);
    expect(['master', 'main']).toContain(branch);
  });

  it('lists branches correctly', () => {
    execFileSync('git', ['commit', '--allow-empty', '-m', 'initial commit'], { cwd: tmpRepo });
    execFileSync('git', ['branch', '-m', 'main'], { cwd: tmpRepo });

    execFileSync('git', ['checkout', '-b', 'feature-1'], { cwd: tmpRepo });
    execFileSync('git', ['commit', '--allow-empty', '-m', 'feature 1 commit'], { cwd: tmpRepo });

    const current = getCurrentBranch(tmpRepo);
    expect(current).toBe('feature-1');

    const defaultB = getDefaultBranch(tmpRepo);
    expect(defaultB).toBe('main');

    const branches = listBranches(tmpRepo);
    expect(branches.length).toBe(2);

    const mainBranch = branches.find((b) => b.name === 'main');
    const featureBranch = branches.find((b) => b.name === 'feature-1');

    expect(mainBranch).toBeDefined();
    expect(featureBranch).toBeDefined();
    expect(featureBranch?.isCurrent).toBe(true);
    expect(mainBranch?.isCurrent).toBe(false);
    expect(featureBranch?.aheadOfDefault).toBe(1);
    expect(featureBranch?.behindDefault).toBe(0);
  });

  it('checks if fully merged', () => {
    execFileSync('git', ['commit', '--allow-empty', '-m', 'initial'], { cwd: tmpRepo });
    execFileSync('git', ['branch', '-m', 'main'], { cwd: tmpRepo });

    execFileSync('git', ['checkout', '-b', 'feat'], { cwd: tmpRepo });
    execFileSync('git', ['commit', '--allow-empty', '-m', 'feat commit'], { cwd: tmpRepo });

    expect(isFullyMerged('feat', 'main', tmpRepo)).toBe(false);

    execFileSync('git', ['checkout', 'main'], { cwd: tmpRepo });
    execFileSync('git', ['merge', 'feat'], { cwd: tmpRepo });

    expect(isFullyMerged('feat', 'main', tmpRepo)).toBe(true);
  });
});
