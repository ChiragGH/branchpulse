import { Command } from 'commander';
import { listCommand } from './commands/list.js';

const program = new Command();

program
  .name('branchpulse')
  .description(`git branch -v tells you when. BranchPulse tells you why, what's left, and whether it's safe to delete.

Examples:
  $ branchpulse
  $ branchpulse list --stale
  $ branchpulse list --sort name`)
  .version('0.1.0')
  .option('--json', 'Machine-readable output (no colors/table)')
  .option('--no-color', 'Disable colors in output');

program
  .command('list', { isDefault: true })
  .description('Dashboard table of all local branches')
  .option('--stale', 'Only branches with no commits in N days')
  .option('--sort <sort>', 'Sort by: name, age, status')
  .action((options, command) => {
    const globalOpts = command.parent.opts();
    listCommand({ ...options, json: globalOpts.json });
  });

program
  .command('note [text]')
  .description('Set or edit the note for the current branch')
  .option('--branch <name>', 'Target a specific branch')
  .action(async (text, options) => {
    const { noteCommand } = await import('./commands/note.js');
    noteCommand(text, options);
  });

program
  .command('status [status]')
  .description(
    'View or set the status of the current branch (todo, in-progress, blocked, review, done)',
  )
  .action(async (status) => {
    const { statusCommand } = await import('./commands/status.js');
    statusCommand(status);
  });

const todoCmd = program
  .command('todo')
  .description('Manage checklist attached to the current branch')
  .action(async () => {
    const { todoCommand } = await import('./commands/todo.js');
    todoCommand('list');
  });

todoCmd
  .command('add <task...>')
  .description('Add a new todo')
  .action(async (taskArgs) => {
    const { todoCommand } = await import('./commands/todo.js');
    todoCommand('add', [taskArgs.join(' ')]);
  });

todoCmd
  .command('done <id>')
  .description('Mark a todo as done')
  .action(async (id) => {
    const { todoCommand } = await import('./commands/todo.js');
    todoCommand('done', [id]);
  });

todoCmd
  .command('rm <id>')
  .description('Remove a todo')
  .action(async (id) => {
    const { todoCommand } = await import('./commands/todo.js');
    todoCommand('rm', [id]);
  });

todoCmd
  .command('list')
  .description('List all todos')
  .action(async () => {
    const { todoCommand } = await import('./commands/todo.js');
    todoCommand('list');
  });

program
  .command('stale')
  .description('List branches with no commits in N days')
  .option('--days <days>', 'Number of days to consider stale')
  .action(async (options, command) => {
    const globalOpts = command.parent.opts();
    const { staleCommand } = await import('./commands/stale.js');
    staleCommand({ ...options, json: globalOpts.json });
  });

program
  .command('clean')
  .description('Interactive cleanup of merged branches and orphaned data')
  .option('--dry-run', 'Show what would be deleted without actually deleting')
  .option(
    '--include-unmerged',
    'Include branches that are not fully merged into the default branch',
  )
  .action(async (options) => {
    const { cleanCommand } = await import('./commands/clean.js');
    await cleanCommand(options);
  });

program
  .command('init')
  .description('Setup .git/branchpulse and install post-checkout hook')
  .option('--team', 'Create .branchpulse.json at repo root for team mode')
  .action(async (options) => {
    const { initCommand } = await import('./commands/init.js');
    initCommand(options);
  });

program
  .command('hook-banner', { hidden: true })
  .description('Print banner (used internally by post-checkout hook)')
  .action(async () => {
    const { hookBannerCommand } = await import('./commands/banner.js');
    hookBannerCommand();
  });

program
  .command('pr')
  .description('Generate Markdown PR description from note, todos, and commits')
  .option('--copy', 'Copy the draft to clipboard')
  .option('--gh', 'Open gh pr create with the draft')
  .action(async (options) => {
    const { prCommand } = await import('./commands/pr.js');
    prCommand(options);
  });

program
  .command('config [key] [value]')
  .description('View or set configuration (e.g. staleDays, defaultBranch)')
  .action(async (key, value) => {
    const { configCommand } = await import('./commands/config.js');
    configCommand(key, value);
  });

program.parse(process.argv);
