import { mkdirSync, writeFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { DEFAULT_STATE, getStoragePath, readState, writeState } from '../src/storage.js';

describe('storage module', () => {
  let tmpRepo: string;

  beforeEach(async () => {
    tmpRepo = await mkdtemp(join(tmpdir(), 'branchpulse-storage-'));
    mkdirSync(join(tmpRepo, '.git'));
  });

  afterEach(async () => {
    await rm(tmpRepo, { recursive: true, force: true });
  });

  it('resolves correct local path', () => {
    const path = getStoragePath(tmpRepo);
    expect(path).toBe(join(tmpRepo, '.git', 'branchpulse', 'local.json'));
  });

  it('resolves team path if .branchpulse.json exists', () => {
    writeFileSync(join(tmpRepo, '.branchpulse.json'), '{}');
    const path = getStoragePath(tmpRepo);
    expect(path).toBe(join(tmpRepo, '.branchpulse.json'));
  });

  it('reads default state if no file exists', () => {
    const state = readState(tmpRepo);
    expect(state).toEqual(DEFAULT_STATE);
  });

  it('writes and reads local state', () => {
    const state = JSON.parse(JSON.stringify(DEFAULT_STATE));
    state.config.staleDays = 30;
    state.branches['feat'] = { status: 'todo' };

    writeState(state, tmpRepo);

    const read = readState(tmpRepo);
    expect(read.config.staleDays).toBe(30);
    expect(read.branches['feat'].status).toBe('todo');
  });
});
