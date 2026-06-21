import { randomBytes } from 'node:crypto';
import pc from 'picocolors';
import { getCurrentBranch } from '../git.js';
import { readState, writeState } from '../storage.js';

export function todoCommand(action?: string, args: string[] = []) {
  const cwd = process.cwd();
  const targetBranch = getCurrentBranch(cwd);

  if (!targetBranch) {
    console.error('Error: Could not determine current branch. Are you in a git repository?');
    process.exit(1);
  }

  const state = readState(cwd);
  if (!state.branches[targetBranch]) {
    state.branches[targetBranch] = { todos: [] };
  }
  const branchData = state.branches[targetBranch];
  if (!branchData.todos) {
    branchData.todos = [];
  }

  switch (action) {
    case 'add': {
      const text = args.join(' ').trim();
      if (!text) {
        console.error('Error: Todo text is required.');
        process.exit(1);
      }
      const id = randomBytes(2).toString('hex');
      branchData.todos.push({ id, text, done: false });
      branchData.updatedAt = new Date().toISOString();
      writeState(state, cwd);
      console.log(`Added todo ${pc.cyan(id)}: ${text}`);
      break;
    }
    case 'done': {
      const id = args[0];
      if (!id) {
        console.error('Error: Todo id is required.');
        process.exit(1);
      }
      const todo = branchData.todos.find((t) => t.id.startsWith(id));
      if (!todo) {
        console.error(`Error: Todo with id '${id}' not found.`);
        process.exit(1);
      }
      todo.done = true;
      branchData.updatedAt = new Date().toISOString();
      writeState(state, cwd);
      console.log(`Marked todo ${pc.cyan(todo.id)} as done.`);
      break;
    }
    case 'rm': {
      const id = args[0];
      if (!id) {
        console.error('Error: Todo id is required.');
        process.exit(1);
      }
      const idx = branchData.todos.findIndex((t) => t.id.startsWith(id));
      if (idx === -1) {
        console.error(`Error: Todo with id '${id}' not found.`);
        process.exit(1);
      }
      const removed = branchData.todos.splice(idx, 1)[0];
      branchData.updatedAt = new Date().toISOString();
      writeState(state, cwd);
      console.log(`Removed todo ${pc.cyan(removed.id)}.`);
      break;
    }
    case 'list':
    case undefined: {
      if (branchData.todos.length === 0) {
        console.log(`No TODOs for branch '${targetBranch}'.`);
        return;
      }
      console.log(`TODOs for branch '${targetBranch}':\n`);
      for (const t of branchData.todos) {
        const checkbox = t.done ? pc.green('[x]') : pc.dim('[ ]');
        const text = t.done ? pc.dim(pc.strikethrough(t.text)) : t.text;
        console.log(`  ${pc.cyan(t.id)} ${checkbox} ${text}`);
      }
      break;
    }
    default: {
      console.error(
        `Error: Unknown todo action '${action}'. Valid actions are add, done, rm, list.`,
      );
      process.exit(1);
    }
  }
}
