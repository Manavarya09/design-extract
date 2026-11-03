import IntegrationsView from './IntegrationsView';

export const metadata = {
  title: 'Integrations — designlang',
  description: 'Send design alerts to Slack, gate pull requests with the Preview Gate action, sync tokens to Figma and connect your coding agent.',
  robots: { index: false },
};

export default function IntegrationsPage() {
  return (
    <main className="acct-page">
      <h1 className="acct-title">Connect your <strong>tools</strong></h1>
      <p className="acct-lede">
        Slack alerts and a weekly report, a pull request gate, Figma variables and your coding agent, all reading the same saved project.
      </p>
      <IntegrationsView />
    </main>
  );
}
