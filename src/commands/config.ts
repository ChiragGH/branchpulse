import { readState, writeState } from '../storage.js';
import pc from 'picocolors';

export function configCommand(key?: string, value?: string) {
  const cwd = process.cwd();
  const state = readState(cwd);

  if (!key) {
    console.log(pc.bold('BranchPulse Configuration:'));
    console.log(JSON.stringify(state.config, null, 2));
    return;
  }

  if (value === undefined) {
    const val = state.config[key as keyof typeof state.config];
    if (val === undefined) {
      console.log(pc.dim(`Config key '${key}' is not set.`));
    } else {
      console.log(`${key} = ${val}`);
    }
    return;
  }

  if (key === 'staleDays') {
    state.config.staleDays = parseInt(value, 10);
  } else if (key === 'defaultBranch') {
    state.config.defaultBranch = value;
  } else {
    console.error(
      pc.red(`Error: Unknown config key '${key}'. Valid keys: staleDays, defaultBranch.`),
    );
    process.exit(1);
  }

  writeState(state, cwd);
  console.log(pc.green(`Set ${key} = ${value}`));
}
