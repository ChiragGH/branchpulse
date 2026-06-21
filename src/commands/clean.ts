import { checkbox, confirm } from '@inquirer/prompts';
import pc from 'picocolors';
import {
  listBranches,
  getDefaultBranch,
  getCurrentBranch,
  isFullyMerged,
  runGitCommand,
} from '../git.js';
import { readState, writeState } from '../storage.js';

export interface CleanOptions {
  dryRun?: boolean;
  includeUnmerged?: boolean;
}

export async function cleanCommand(options: CleanOptions) {
  const cwd = process.cwd();
  const state = readState(cwd);

  const defaultBranch = getDefaultBranch(cwd);
  const currentBranch = getCurrentBranch(cwd);
  const allBranches = listBranches(cwd);

  const candidates = allBranches.filter(
    (b) => b.name !== defaultBranch && b.name !== currentBranch,
  );

  const choices = [];

  for (const b of candidates) {
    const merged = isFullyMerged(b.name, defaultBranch, cwd);
    if (!merged && !options.includeUnmerged) {
      continue;
    }

    choices.push({
      name: `${b.name} ${merged ? pc.green('(Merged)') : pc.yellow('(Unmerged)')}`,
      value: { name: b.name, merged },
      checked: merged,
    });
  }

  if (choices.length === 0) {
    console.log(pc.dim('No branches to clean up.'));
  } else {
    const selected = await checkbox({
      message: 'Select branches to delete:',
      choices,
    });

    if (selected.length === 0) {
      console.log(pc.dim('No branches selected.'));
    } else {
      let proceed = true;
      const hasUnmerged = selected.some((s) => !s.merged);

      if (hasUnmerged) {
        console.log(pc.yellow('\nWARNING: You selected branches that are NOT fully merged.'));
        proceed = await confirm({ message: 'Are you sure you want to force-delete them?' });
      }

      if (proceed) {
        for (const s of selected) {
          if (options.dryRun) {
            console.log(`[Dry Run] Would delete branch: ${s.name}`);
          } else {
            try {
              const flag = s.merged ? '-d' : '-D';
              runGitCommand(['branch', flag, s.name], cwd);
              console.log(pc.green(`Deleted branch ${s.name}`));
            } catch (err: any) {
              console.error(pc.red(`Failed to delete ${s.name}: ${err.message}`));
            }
          }
        }
      }
    }
  }

  // Detect orphaned BranchPulse data entries
  const currentBranchNames = new Set(allBranches.map((b) => b.name));
  const orphans = Object.keys(state.branches).filter((name) => !currentBranchNames.has(name));

  if (orphans.length > 0) {
    console.log('');
    const prune = await confirm({
      message: `Found ${orphans.length} orphaned BranchPulse data entries (branches that no longer exist). Prune them?`,
      default: true,
    });

    if (prune) {
      if (options.dryRun) {
        console.log(`[Dry Run] Would prune orphaned data for: ${orphans.join(', ')}`);
      } else {
        for (const o of orphans) {
          delete state.branches[o];
        }
        writeState(state, cwd);
        console.log(pc.green(`Pruned ${orphans.length} orphaned entries.`));
      }
    }
  }
}
