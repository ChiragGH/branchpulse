import pc from 'picocolors';
import { getCurrentBranch } from '../git.js';
import { readState, type Status, writeState } from '../storage.js';
import { getStatusMeta } from '../utils/format.js';

const VALID_STATUSES: Status[] = ['todo', 'in-progress', 'blocked', 'review', 'done'];

export function statusCommand(statusStr?: string) {
  const cwd = process.cwd();
  const targetBranch = getCurrentBranch(cwd);

  if (!targetBranch) {
    console.error('Error: Could not determine current branch. Are you in a git repository?');
    process.exit(1);
  }

  const state = readState(cwd);

  if (!statusStr) {
    const currentStatus = state.branches[targetBranch]?.status;
    const meta = getStatusMeta(currentStatus);
    if (!currentStatus) {
      console.log(`Branch '${targetBranch}' has no status set.`);
    } else {
      console.log(`Branch '${targetBranch}' status: ${meta.emoji} ${meta.color(meta.label)}`);
    }
    return;
  }

  const status = statusStr.toLowerCase() as Status;
  if (!VALID_STATUSES.includes(status)) {
    console.error(`Error: Invalid status '${statusStr}'.`);
    console.error(`Valid statuses are: ${VALID_STATUSES.map((s) => pc.bold(s)).join(', ')}`);
    process.exit(1);
  }

  if (!state.branches[targetBranch]) {
    state.branches[targetBranch] = {};
  }

  state.branches[targetBranch].status = status;
  state.branches[targetBranch].updatedAt = new Date().toISOString();
  writeState(state, cwd);

  const meta = getStatusMeta(status);
  console.log(
    `Status updated for branch '${targetBranch}': ${meta.emoji} ${meta.color(meta.label)}`,
  );
}
