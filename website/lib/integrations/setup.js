// Copy-paste text for /integrations. Pure, so a test can check it.

// Bump with each release; tests/preview-gate.test.js fails when it differs from package.json.
export const ACTION_REF = 'v13.3.2';

export function gateWorkflow(ref = ACTION_REF) {
  return `name: Preview Gate
on:
  pull_request:
    paths: ['src/**', 'app/**', '**/*.css', 'tailwind.config.*']

permissions:
  contents: read
  pull-requests: write

jobs:
  gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '22' }

      # Wait for your host's preview and expose its URL (Vercel shown).
      - uses: patrickedqvist/wait-for-vercel-preview@v1.3.2
        id: preview
        with:
          token: \${{ secrets.GITHUB_TOKEN }}
          max_timeout: 300

      - uses: Manavarya09/design-extract/github-action@${ref}
        with:
          preview-url: \${{ steps.preview.outputs.url }}
          designlang-key: \${{ secrets.DESIGNLANG_KEY }}
          fail-on: major          # none | patch | minor | major
          fail-on-a11y: true
          fail-on-brand: error    # none | error | warn
`;
}

export const SLACK_STEPS = [
  'In Slack, open api.slack.com/apps and choose Create New App, From scratch.',
  'Open Incoming Webhooks, switch it on, then Add New Webhook to Workspace and pick the channel.',
  'Copy the webhook URL. It starts with https://hooks.slack.com/services/.',
  'Paste it below. We send a test message first and only save the URL if Slack accepts it.',
];

export const FIGMA_STEPS = [
  'Create a context key on your project page (Connect). A key that follows the latest snapshot can pick snapshots and a dark-mode capture.',
  'In Figma, choose Plugins, Development, Import plugin from manifest, and select figma-plugin/manifest.json from the designlang repo.',
  'Run the plugin, paste the key and press Add project, then Sync to Figma.',
  'Capture the site again later and sync again: variables, aliases and styles update in place.',
];

export const MCP_STEPS = [
  'Open a saved project and go to Connect.',
  'Create a token and copy the one-line command for Claude Code, Cursor or any MCP client.',
  'Ask your agent to build UI. It reads the project\'s current tokens and rules instead of guessing.',
];
