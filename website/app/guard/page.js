import GuardView from './GuardView';

export const metadata = {
  title: 'Brand Guard — designlang',
  description: 'Your AI can\'t go off-brand. One brand per workspace, served to Cursor, Claude Code, Copilot, Windsurf and Codex over MCP, checked on every pull request with a one-click fix, and watched on the live site.',
};

export default function GuardPage() {
  return (
    <main>
      <GuardView />
    </main>
  );
}
