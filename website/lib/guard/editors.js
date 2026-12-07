// One-step "Connect your AI editor": the exact MCP config for each editor.
// Pure, so every snippet is tested. The token goes in a header, never in the
// URL. Files that are likely to be committed read it from an environment
// variable instead of holding it.

import { mcpUrl } from '../context/setup.js';

export const EDITORS = ['cursor', 'claude', 'vscode', 'windsurf', 'codex'];
export const ENV_VAR = 'DESIGNLANG_KEY';

export function editorSetups(base, token) {
  const url = mcpUrl(base);
  const t = token || 'dlk_YOUR_KEY';
  const auth = { Authorization: `Bearer ${t}` };
  return {
    cursor: {
      name: 'Cursor',
      file: '.cursor/mcp.json',
      hint: 'Save in your project (or ~/.cursor/mcp.json for every project). Add it to .gitignore: it holds your key.',
      lang: 'json',
      text: JSON.stringify({ mcpServers: { designlang: { url, headers: auth } } }, null, 2),
    },
    claude: {
      name: 'Claude Code',
      file: null,
      hint: 'Run once in your project. Add --scope user to use it in every project.',
      lang: 'shell',
      text: `claude mcp add --transport http designlang ${url} --header "Authorization: Bearer ${t}"`,
    },
    vscode: {
      name: 'VS Code (Copilot)',
      file: '.vscode/mcp.json',
      hint: 'Safe to commit: VS Code asks each person for their key once and stores it securely.',
      lang: 'json',
      text: JSON.stringify({
        inputs: [{ type: 'promptString', id: 'designlang-key', description: 'designlang key (dlk_...)', password: true }],
        servers: { designlang: { type: 'http', url, headers: { Authorization: 'Bearer ${input:designlang-key}' } } },
      }, null, 2),
    },
    windsurf: {
      name: 'Windsurf',
      file: '~/.codeium/windsurf/mcp_config.json',
      hint: 'Open Windsurf Settings, Cascade, MCP servers, "View raw config", and add this entry.',
      lang: 'json',
      text: JSON.stringify({ mcpServers: { designlang: { serverUrl: url, headers: auth } } }, null, 2),
    },
    codex: {
      name: 'Codex',
      file: '~/.codex/config.toml',
      hint: `Add to your Codex config, then export ${ENV_VAR} in your shell profile.`,
      lang: 'toml',
      text: `# export ${ENV_VAR}=${t}\n[mcp_servers.designlang]\nurl = "${url}"\nbearer_token_env_var = "${ENV_VAR}"`,
    },
  };
}

/** A GitHub Actions workflow for teams that cannot install the GitHub App. */
export function actionWorkflow(base) {
  const site = String(base || '').replace(/\/$/, '');
  return `name: brand-guard
on: pull_request
permissions:
  contents: read
jobs:
  brand:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: 22 }
      # Reads your code only; nothing from the repo is executed.
      - run: npx --yes designlang@latest check . --context ${site} --format github
        env:
          ${ENV_VAR}: \${{ secrets.${ENV_VAR} }}
`;
}
