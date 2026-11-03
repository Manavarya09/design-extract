import { test } from 'node:test';
import assert from 'node:assert/strict';
import { setupSnippets, mcpUrl } from './context/setup.js';

test('builds the MCP url without a trailing slash', () => {
  assert.equal(mcpUrl('https://api.designlang.app/'), 'https://api.designlang.app/api/mcp');
});

test('every client snippet carries the token in a header, never in the URL', () => {
  const s = setupSnippets('https://api.designlang.app', 'dlk_abc');
  assert.match(s['Claude Code'].text, /^claude mcp add --transport http designlang https:\/\/api\.designlang\.app\/api\/mcp --header "Authorization: Bearer dlk_abc"$/);
  const cursor = JSON.parse(s.Cursor.text);
  assert.equal(cursor.mcpServers.designlang.headers.Authorization, 'Bearer dlk_abc');
  assert.equal(cursor.mcpServers.designlang.url, 'https://api.designlang.app/api/mcp');
  for (const { text } of Object.values(s)) assert.ok(!/api\/mcp\?/.test(text));
});

test('the shared .mcp.json reads the token from the environment', () => {
  const other = setupSnippets('https://api.designlang.app', 'dlk_abc').Other.text;
  const json = JSON.parse(other.slice(other.indexOf('{')));
  assert.equal(json.mcpServers.designlang.headers.Authorization, 'Bearer ${DESIGNLANG_KEY}');
  assert.equal(json.mcpServers.designlang.type, 'http');
});

test('shows a placeholder before a token exists', () => {
  assert.match(setupSnippets('https://x.test').CLI.text, /DESIGNLANG_KEY=dlk_YOUR_TOKEN npx designlang check/);
});
