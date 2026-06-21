# BranchPulse

**`git branch -v` tells you when. BranchPulse tells you why, what's left, and whether it's safe to delete.**

BranchPulse is a zero-config, 100% local CLI that tracks the status, purpose, and health of your Git branches. Every developer who has ever returned to a branch after two weeks and thought *"why did I make this, and what's left?"* needs BranchPulse.

- 🔒 **100% Local-First:** No servers, no accounts, no AI calls. Data lives in `.git/branchpulse/local.json`.
- ⚡ **Blazing Fast:** Built in TypeScript, heavily optimized, sub-50ms execution times.
- 🤝 **Team Mode:** Share branch intents with your team by committing `.branchpulse.json`.

## Installation

\`\`\`bash
npm install -g branchpulse
\`\`\`

*(Or run instantly via `npx branchpulse`)*

## Quick Start

1. Inside any Git repository, initialize BranchPulse to install the helpful `post-checkout` hook:
   \`\`\`bash
   branchpulse init
   \`\`\`

2. Add a note to your current branch:
   \`\`\`bash
   branchpulse note "Fixing the race condition in the payment gateway"
   \`\`\`

3. View your dashboard of all branches:
   \`\`\`bash
   branchpulse list
   \`\`\`

## Features & Commands

### Dashboard
\`\`\`bash
branchpulse list [--stale] [--sort name|age|status] [--json]
\`\`\`
Shows a beautiful CLI table displaying branch status, relative age, ahead/behind counts against the default branch, truncated notes, and TODO checklist progress.

### Context & Notes
\`\`\`bash
branchpulse note [text]
\`\`\`
Set or edit the note for the current branch. If no text is provided, opens your `$EDITOR`.

### Status
\`\`\`bash
branchpulse status [status]
\`\`\`
Mark a branch as `todo`, `in-progress`, `blocked`, `review`, or `done`.

### Checklists
\`\`\`bash
branchpulse todo add "Write unit tests"
branchpulse todo done <id>
branchpulse todo rm <id>
branchpulse todo list
\`\`\`
Keep a lightweight, branch-specific task list so you always know what's left.

### Pull Requests
\`\`\`bash
branchpulse pr [--copy] [--gh]
\`\`\`
Generates a markdown PR description summarizing your context (Note), remaining tasks (TODOs), and all commits since the branch diverged. Automatically opens `gh pr create` if the GitHub CLI is installed.

### Cleanup
\`\`\`bash
branchpulse clean [--dry-run] [--include-unmerged]
branchpulse stale [--days 14]
\`\`\`
Interactively select branches to safely delete (`git branch -d`). Identifies fully merged branches and prunes orphaned BranchPulse data.

## Configuration

View or set configurations:
\`\`\`bash
branchpulse config staleDays 30
branchpulse config defaultBranch main
\`\`\`

To enable **Team Mode**, run:
\`\`\`bash
branchpulse init --team
\`\`\`
This creates a `.branchpulse.json` file at the root of your repository. Commit this file, and your branch intents will be shared with everyone on your team!

## License
MIT
