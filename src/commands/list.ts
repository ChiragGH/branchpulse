import Table from 'cli-table3';
import pc from 'picocolors';
import { listBranches } from '../git.js';
import { readState } from '../storage.js';
import { formatRelativeTime, getStatusMeta } from '../utils/format.js';

export interface ListOptions {
  stale?: boolean;
  sort?: 'name' | 'age' | 'status';
  json?: boolean;
}

export function listCommand(options: ListOptions) {
  const cwd = process.cwd();
  const branches = listBranches(cwd);
  const state = readState(cwd);

  const staleDays = state.config.staleDays || 14;
  const staleMs = staleDays * 24 * 60 * 60 * 1000;
  const now = Date.now();

  let filtered = branches;

  if (options.stale) {
    filtered = filtered.filter((b) => now - b.lastCommitDate.getTime() > staleMs);
  }

  const enriched = filtered.map((b) => {
    const data = state.branches[b.name] || {};
    const meta = getStatusMeta(data.status);

    // Sort keys
    const ageMs = now - b.lastCommitDate.getTime();
    let statusRank = 0;
    switch (data.status) {
      case 'in-progress':
        statusRank = 1;
        break;
      case 'review':
        statusRank = 2;
        break;
      case 'todo':
        statusRank = 3;
        break;
      case 'blocked':
        statusRank = 4;
        break;
      case 'done':
        statusRank = 5;
        break;
      default:
        statusRank = 6;
        break;
    }

    return {
      ...b,
      ...data,
      meta,
      ageMs,
      statusRank,
    };
  });

  // Sort
  if (options.sort === 'name') {
    enriched.sort((a, b) => a.name.localeCompare(b.name));
  } else if (options.sort === 'status') {
    enriched.sort((a, b) => a.statusRank - b.statusRank);
  } else {
    // Default to age (most recently active first)
    enriched.sort((a, b) => a.ageMs - b.ageMs);
  }

  if (options.json) {
    // Strip styling logic from the meta to avoid function serialization issues
    const jsonSafe = enriched.map((e) => {
      const { meta, statusRank, ageMs, ...rest } = e;
      return rest;
    });
    console.log(JSON.stringify(jsonSafe, null, 2));
    return;
  }

  if (enriched.length === 0) {
    console.log(pc.dim('No branches found.'));
    return;
  }

  const table = new Table({
    head: [
      pc.bold('Branch'),
      pc.bold('Status'),
      pc.bold('Age'),
      pc.bold('Diff'),
      pc.bold('Note'),
      pc.bold('TODOs'),
    ],
    chars: {
      top: '─',
      'top-mid': '┬',
      'top-left': '╭',
      'top-right': '╮',
      bottom: '─',
      'bottom-mid': '┴',
      'bottom-left': '╰',
      'bottom-right': '╯',
      left: '│',
      'left-mid': '├',
      mid: '─',
      'mid-mid': '┼',
      right: '│',
      'right-mid': '┤',
      middle: '│',
    },
    style: { head: [], border: ['dim'] },
  });

  // terminal width logic
  const termWidth = process.stdout.columns || 100;
  const maxNoteWidth = Math.max(20, termWidth - 70);

  for (const b of enriched) {
    let nameStr = b.name;
    if (b.isCurrent) {
      nameStr = pc.green(pc.bold(`* ${nameStr}`));
    }

    const statusStr = `${b.meta.emoji} ${b.meta.color(b.meta.label)}`;
    const ageStr = formatRelativeTime(b.lastCommitDate);

    let diffStr = '-';
    if (b.aheadOfDefault > 0 || b.behindDefault > 0) {
      diffStr = `${pc.green(`↑${b.aheadOfDefault}`)} ${pc.red(`↓${b.behindDefault}`)}`;
    }

    let noteStr = b.note || pc.dim('-');
    if (noteStr.length > maxNoteWidth) {
      noteStr = `${noteStr.slice(0, maxNoteWidth - 3)}...`;
    }

    let todoStr = '-';
    if (b.todos && b.todos.length > 0) {
      const done = b.todos.filter((t) => t.done).length;
      const total = b.todos.length;
      todoStr = done === total ? pc.green(`${done}/${total}`) : pc.yellow(`${done}/${total}`);
    }

    table.push([nameStr, statusStr, ageStr, diffStr, noteStr, todoStr]);
  }

  console.log(table.toString());
}
