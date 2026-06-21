# Contributing to BranchPulse

First off, thank you for considering contributing to BranchPulse!

## Development Setup

1. Clone the repo:
   \`\`\`bash
   git clone https://github.com/YOUR_GITHUB_USERNAME/branchpulse.git
   cd branchpulse
   \`\`\`

2. Install dependencies:
   \`\`\`bash
   npm install
   \`\`\`

3. Run the development build:
   \`\`\`bash
   npm run build
   \`\`\`

4. Run tests:
   \`\`\`bash
   npm test
   \`\`\`

## Architecture

BranchPulse is a pure CLI tool built with TypeScript.
- \`src/git.ts\`: Exclusively shells out to `git` locally. No human-formatted output parsing.
- \`src/storage.ts\`: Handles the dual local/team `.json` storage engine.
- \`src/commands/\`: Commander.js sub-commands.

## Submitting Pull Requests

- Keep it simple. BranchPulse is meant to be lightweight and zero-config.
- Ensure all tests pass.
- Format code using Biome (\`npm run format\`).
- If you add a new feature, add a corresponding test in \`tests/cli.test.ts\`.

Thank you for your help!
