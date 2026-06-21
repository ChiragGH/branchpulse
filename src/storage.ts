import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export type Status = 'todo' | 'in-progress' | 'blocked' | 'review' | 'done';

export interface Todo {
  id: string;
  text: string;
  done: boolean;
}

export interface BranchData {
  note?: string;
  status?: Status;
  todos?: Todo[];
  updatedAt?: string;
}

export interface BranchPulseState {
  version: number;
  config: {
    staleDays: number;
    defaultBranch: string;
  };
  branches: Record<string, BranchData>;
}

export const DEFAULT_STATE: BranchPulseState = {
  version: 1,
  config: {
    staleDays: 14,
    defaultBranch: 'main',
  },
  branches: {},
};

export function getStoragePath(cwd: string = process.cwd()): string {
  const teamPath = join(cwd, '.branchpulse.json');
  if (existsSync(teamPath)) {
    return teamPath;
  }
  return join(cwd, '.git', 'branchpulse', 'local.json');
}

export function readState(cwd: string = process.cwd()): BranchPulseState {
  const storagePath = getStoragePath(cwd);
  if (!existsSync(storagePath)) {
    return JSON.parse(JSON.stringify(DEFAULT_STATE)); // simple clone
  }

  try {
    const raw = readFileSync(storagePath, 'utf8');
    const parsed = JSON.parse(raw) as BranchPulseState;
    // merge with defaults to ensure schema migration/safeguards
    return {
      version: parsed.version || DEFAULT_STATE.version,
      config: { ...DEFAULT_STATE.config, ...(parsed.config || {}) },
      branches: parsed.branches || {},
    };
  } catch {
    return JSON.parse(JSON.stringify(DEFAULT_STATE));
  }
}

export function writeState(state: BranchPulseState, cwd: string = process.cwd()): void {
  const storagePath = getStoragePath(cwd);

  // Ensure directory exists for local mode
  const isLocal = storagePath.includes('.git');
  if (isLocal) {
    const dir = join(cwd, '.git', 'branchpulse');
    if (!existsSync(dir)) {
      mkdirSync(dir, { recursive: true });
    }
  }

  writeFileSync(storagePath, JSON.stringify(state, null, 2), 'utf8');
}
