import { getCurrentBranch, getDefaultBranch, runGitCommand } from '../git.js';
import { readState } from '../storage.js';
import clipboardy from 'clipboardy';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import pc from 'picocolors';

export interface PrOptions {
  copy?: boolean;
  gh?: boolean;
}

export function prCommand(options: PrOptions) {
  const cwd = process.cwd();
  const targetBranch = getCurrentBranch(cwd);
  const defaultBranch = getDefaultBranch(cwd);

  if (!targetBranch) {
    console.error('Error: Could not determine current branch.');
    process.exit(1);
  }

  const state = readState(cwd);
  const data = state.branches[targetBranch] || {};

  let commits: string[] = [];
  try {
    const output = runGitCommand(['log', '--format=%s', `${defaultBranch}...${targetBranch}`], cwd);
    if (output) {
      commits = output.split('\n').filter(Boolean);
    }
  } catch {
    // Ignore errors
  }

  let prBody = '';

  if (data.note) {
    prBody += `## Context\n${data.note}\n\n`;
  }

  if (data.todos && data.todos.length > 0) {
    prBody += `## Tasks\n`;
    for (const t of data.todos) {
      prBody += `- [${t.done ? 'x' : ' '}] ${t.text}\n`;
    }
    prBody += '\n';
  }

  if (commits.length > 0) {
    prBody += `## Commits\n`;
    for (const c of commits) {
      prBody += `- ${c}\n`;
    }
    prBody += '\n';
  }

  if (!prBody.trim()) {
    console.log(pc.yellow('Nothing to generate. Add a note, todos, or commits first.'));
    return;
  }

  console.log(pc.bold('--- PR Description Draft ---'));
  console.log(prBody);
  console.log(pc.bold('----------------------------\n'));

  if (options.copy) {
    try {
      clipboardy.writeSync(prBody);
      console.log(pc.green('Copied to clipboard.'));
    } catch (err) {
      console.error(pc.red('Failed to copy to clipboard. Please copy manually from above.'));
    }
  }

  if (options.gh) {
    try {
      execFileSync('gh', ['--version']);
    } catch {
      console.error(pc.red('Error: "gh" CLI is not available on PATH.'));
      process.exit(1);
    }

    const tmpFile = join(tmpdir(), `branchpulse-pr-${Date.now()}.md`);
    writeFileSync(tmpFile, prBody, 'utf8');

    console.log(pc.cyan(`Opening gh pr create with draft...`));
    try {
      execFileSync('gh', ['pr', 'create', '--body-file', tmpFile], { stdio: 'inherit' });
    } catch (err: any) {
      console.error(pc.red(`gh command failed: ${err.message}`));
    }
  }
}
