import ConnectView from './ConnectView';

export const metadata = {
  title: 'Connect your agent — designlang',
  description: 'Serve a saved project\'s design tokens to Claude Code or Cursor, and check code against them.',
  robots: { index: false },
};

export default function ConnectPage() {
  return (
    <main className="acct-page">
      <h1 className="acct-title">Connect your <strong>agent</strong></h1>
      <p className="acct-lede">
        Give Claude Code or Cursor this project&apos;s current tokens and rules over MCP, then check what it wrote.
      </p>
      <ConnectView />
    </main>
  );
}
