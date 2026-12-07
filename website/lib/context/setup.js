// The setup snippets a user pastes into their agent. Pure, so it is tested.
// The token is placed in a header (never the URL). The shared-file variants
// reference an environment variable so a committed .mcp.json holds no secret.

export function mcpUrl(base) {
  return `${String(base || '').replace(/\/$/, '')}/api/mcp`;
}

export function setupSnippets(base, token) {
  const url = mcpUrl(base);
  const t = token || 'dlk_YOUR_TOKEN';
  return {
    'Claude Code': {
      hint: 'Run once in your project. Add --scope user to use it everywhere.',
      text: `claude mcp add --transport http designlang ${url} --header "Authorization: Bearer ${t}"`,
    },
    Cursor: {
      hint: 'Save as .cursor/mcp.json (or ~/.cursor/mcp.json). Keep it out of git.',
      text: JSON.stringify({ mcpServers: { designlang: { url, headers: { Authorization: `Bearer ${t}` } } } }, null, 2),
    },
    Other: {
      hint: 'Save as .mcp.json. It reads the token from your environment, so it is safe to commit.',
      text: `export DESIGNLANG_KEY=${t}\n\n${JSON.stringify({ mcpServers: { designlang: { type: 'http', url, headers: { Authorization: 'Bearer ${DESIGNLANG_KEY}' } } } }, null, 2)}`,
    },
    CLI: {
      hint: 'Lint your code against this project in CI or locally. Your code never leaves the machine.',
      text: `DESIGNLANG_KEY=${t} npx designlang check src --context ${String(base || '').replace(/\/$/, '')}`,
    },
  };
}
