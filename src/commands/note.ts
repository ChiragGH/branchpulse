import { getCurrentBranch } from '../git.js';
import { readState, writeState } from '../storage.js';
import { openEditor } from '../utils/editor.js';

export interface NoteOptions {
  branch?: string;
}

export function noteCommand(text: string | undefined, options: NoteOptions) {
  const cwd = process.cwd();
  const targetBranch = options.branch || getCurrentBranch(cwd);

  if (!targetBranch) {
    console.error('Error: Could not determine current branch. Are you in a git repository?');
    process.exit(1);
  }

  const state = readState(cwd);

  if (!state.branches[targetBranch]) {
    state.branches[targetBranch] = {};
  }

  let newNote = text;

  if (newNote === undefined) {
    const existingNote = state.branches[targetBranch].note || '';
    const initialContent = existingNote
      ? existingNote
      : `# Note for branch: ${targetBranch}\n# Lines starting with '#' will be ignored.\n`;

    const editorContent = openEditor(initialContent);

    // Filter out comments and trim
    newNote = editorContent
      .split('\n')
      .filter((line) => !line.trimStart().startsWith('#'))
      .join('\n')
      .trim();
  }

  if (newNote) {
    state.branches[targetBranch].note = newNote;
    state.branches[targetBranch].updatedAt = new Date().toISOString();
    writeState(state, cwd);
    console.log(`Note updated for branch '${targetBranch}'.`);
  } else {
    delete state.branches[targetBranch].note;
    writeState(state, cwd);
    console.log(`Note cleared for branch '${targetBranch}'.`);
  }
}
