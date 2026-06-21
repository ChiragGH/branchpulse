import { execFileSync } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';

describe('cli integration', () => {
  let tmpRepo: string;
  const cliPath = join(process.cwd(), 'dist', 'index.js');

  beforeAll(() => {
    execFileSync('npm', ['run', 'build'], { cwd: process.cwd(), shell: true });
  });

  beforeEach(async () => {
    tmpRepo = await mkdtemp(join(tmpdir(), 'branchpulse-cli-test-'));
    execFileSync('git', ['init'], { cwd: tmpRepo });
    execFileSync('git', ['config', 'user.email', 'test@example.com'], { cwd: tmpRepo });
    execFileSync('git', ['config', 'user.name', 'Test User'], { cwd: tmpRepo });
    execFileSync('git', ['commit', '--allow-empty', '-m', 'initial commit'], { cwd: tmpRepo });
    execFileSync('git', ['branch', '-m', 'main'], { cwd: tmpRepo });
  });

  afterEach(async () => {
    await rm(tmpRepo, { recursive: true, force: true });
  });

  function runCli(args: string[]) {
    // Some commands use color codes which break string matches unless we strip them
    // Or we can just use --no-color
    return execFileSync('node', [cliPath, ...args, '--no-color'], {
      cwd: tmpRepo,
      encoding: 'utf8',
    }).trim();
  }

  it('sets status and reads JSON output', () => {
    runCli(['status', 'in-progress']);

    // --json should be unaffected by colors anyway
    const listJson = JSON.parse(runCli(['list', '--json']));
    expect(listJson).toHaveLength(1);
    expect(listJson[0].name).toBe('main');
    expect(listJson[0].status).toBe('in-progress');
  });

  it('manages todos', () => {
    runCli(['todo', 'add', 'My new task']);
    let listOutput = runCli(['todo', 'list']);
    expect(listOutput).toContain('My new task');
    expect(listOutput).toContain('[ ]');

    // Get id
    const match = listOutput.match(/([a-f0-9]{4})\s+\[ \]/);
    expect(match).not.toBeNull();
    const id = match?.[1];
    if (!id) throw new Error('Could not find todo id');

    runCli(['todo', 'done', id]);
    listOutput = runCli(['todo', 'list']);
    expect(listOutput).toContain('[x]');

    runCli(['todo', 'rm', id]);
    listOutput = runCli(['todo', 'list']);
    expect(listOutput).toContain('No TODOs');
  });

  it('handles stale command gracefully', () => {
    const output = runCli(['stale']);
    expect(output).toContain('No stale branches found');
  });

  it('generates pr description', () => {
    runCli(['todo', 'add', 'My new task']);
    const output = runCli(['pr']);
    expect(output).toContain('--- PR Description Draft ---');
    expect(output).toContain('My new task');
  });
});
