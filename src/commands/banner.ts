import { getCurrentBranch } from '../git.js';
import { readState } from '../storage.js';
import { getStatusMeta } from '../utils/format.js';
import pc from 'picocolors';
import Table from 'cli-table3';

export function hookBannerCommand() {
  const cwd = process.cwd();
  const targetBranch = getCurrentBranch(cwd);
  if (!targetBranch) return;

  const state = readState(cwd);
  const data = state.branches[targetBranch];

  if (!data || (!data.note && !data.status && (!data.todos || data.todos.length === 0))) {
    return;
  }

  const table = new Table({
    head: [pc.cyan(pc.bold(` ${targetBranch} `))],
    chars: {
      top: '─',
      'top-mid': '─',
      'top-left': '╭',
      'top-right': '╮',
      bottom: '─',
      'bottom-mid': '─',
      'bottom-left': '╰',
      'bottom-right': '╯',
      left: '│',
      'left-mid': '│',
      mid: '',
      'mid-mid': '',
      right: '│',
      'right-mid': '│',
      middle: '',
    },
    style: { head: [], border: ['dim'] },
    colWidths: [Math.max(50, Math.min(80, process.stdout.columns || 80) - 4)],
    wordWrap: true,
  });

  if (data.status) {
    const meta = getStatusMeta(data.status);
    table.push([`Status: ${meta.emoji} ${meta.color(meta.label)}`]);
  }

  if (data.note) {
    table.push([`Note: ${data.note}`]);
  }

  if (data.todos && data.todos.length > 0) {
    const done = data.todos.filter((t) => t.done).length;
    table.push([`TODOs: ${done}/${data.todos.length} done`]);
  }

  console.log(table.toString());
}
