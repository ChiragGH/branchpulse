import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export function openEditor(initialContent: string): string {
  // Use user's preferred editor, or gracefully fallback
  const editor =
    process.env.EDITOR || process.env.VISUAL || (process.platform === 'win32' ? 'notepad' : 'nano');
  const tmpFile = join(tmpdir(), `branchpulse-note-${Date.now()}.txt`);

  writeFileSync(tmpFile, initialContent, 'utf8');
  try {
    execFileSync(editor, [tmpFile], { stdio: 'inherit' });
  } catch (_error) {
    throw new Error(
      `Failed to open editor: ${editor}. Please set the EDITOR environment variable.`,
    );
  }

  return readFileSync(tmpFile, 'utf8').trim();
}
