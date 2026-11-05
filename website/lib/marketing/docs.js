import { publicBlocks } from './public-filter.js';
import { APP_ORIGIN } from '../app-routes.js';
import { PLANS, PLAN, FREE_RUNS } from '../plan.js';
// The CLI version, from the reference generated from the CLI source.
import cliReference from '../docs/cli-reference.json' with { type: 'json' };

const n = (v) => v.toLocaleString('en-US');

const PROJECTS = `${APP_ORIGIN}/projects`;
const BRAND = `${APP_ORIGIN}/brand`;
const GUARD = `${APP_ORIGIN}/guard`;

const VERIFY_MCP_JSON = JSON.stringify({
  mcpServers: { designlang: { command: 'npx', args: ['-y', 'designlang', 'mcp'], env: { DESIGNLANG_BRAND_TOKEN: '<your brand token>' } } },
}, null, 2);
// Help center content as plain data, rendered by app/docs/[slug]/page.js.
// No MDX. Blocks are tuples:
//   ['p', text]  ['h2', text]  ['h3', text]  ['ul', [text...]]  ['ol', [text...]]
//   ['code', text]  ['callout', text, 'note'?]  ['table', [header...], [[cell...]...]]
// Inline text may hold `code` and [label](href). Facts come from the shipped
// code and docs/plans; credit numbers match website/lib/plan.js.

export const DOC_GROUPS = [
  'Start here',
  'Command line',
  'Connect your tools',
];

const ALL_DOCS = [
  {
    slug: 'getting-started',
    group: 'Start here',
    title: 'Getting started',
    summary: 'Read your first site from the command line or the browser in about a minute.',
    blocks: [
      ['p', 'designlang reads a live website with a headless browser and writes out its design system: colours, type, spacing, shadows, motion and components, as W3C DTCG tokens, a Tailwind config, CSS variables, a DESIGN.md and more. There are two ways to run it.'],
      ['h2', 'Option 1: the CLI (free)'],
      ['p', 'You need Node.js 20 or later. There is no account and no API key.'],
      ['code', 'npx designlang stripe.com'],
      ['p', 'Everything lands in `./design-extract-output`. The first run downloads a Chromium build; if you would rather reuse the Chrome you have, add `--system-chrome`. Run `npx designlang install-browser` to fetch the bundled one ahead of time.'],
      ['h3', 'Useful first flags'],
      ['ul', [
        '`--dark` also reads the dark mode.',
        '`--pages 5` reads five more canonical pages (pricing, docs, blog and so on).',
        '`--platforms all` adds iOS, Android, Flutter and WordPress output.',
        '`--pdf` renders a brand-book PDF.',
        '`--json` prints the raw result for scripts and CI.',
      ]],
      ['p', 'The full list is in the [CLI reference](/docs/cli-reference).'],
      ['h2', 'What next'],
      ['ul', [
        'Give your AI editor the real brand rules: [MCP setup](/docs/mcp).',
        'Catch drift on pull requests: [GitHub Action](/docs/github-action).',
      ]],
    ],
  },

  {
    slug: 'cli-reference',
    group: 'Command line',
    title: 'CLI reference',
    summary: 'Every command and flag in the designlang CLI, generated from the source.',
    special: 'cli',
    blocks: [],
  },

  {
    slug: 'cloud-vault',
    group: 'designlang Cloud',
    title: 'Vault and diff',
    summary: 'Save snapshots into projects, compare any two, and share the result.',
    blocks: [
      ['p', 'The Vault is where designlang Cloud keeps your results. A project is one site. A snapshot is one immutable reading of it, small enough to store hundreds, with a screenshot kept for a limited time.'],
      ['h2', 'Save a snapshot'],
      ['ol', [
        'Read a site from the [watch page](/watch), or use the Chrome extension.',
        'Choose Save to project, and pick or create a project.',
        'Open the project to see its timeline. Pin a snapshot to keep it out of pruning.',
      ]],
      ['p', 'A snapshot cannot be edited after it is saved. Only its label and its pin can change.'],
      ['h2', 'Compare two snapshots'],
      ['p', 'Open a project, pick two snapshots and open the compare view. The diff groups changes by role (colours, type, spacing, radii and shadows, motion, components), gives each a severity and sums them into a 0 to 100 drift score. Colours are compared in OKLab, so a shift you cannot see is not reported.'],
      ['h2', 'Share'],
      ['p', 'Copy a share link to a snapshot or a comparison. The link shows that page, not your account.'],
      ['h2', 'Limits'],
      ['table', ['Plan', 'Projects', 'Monitors'], [
        ['Free', '1', '0'],
        ['Pro', '10', '10'],
        ['Team', '50', '25'],
        ['Agency', '200', '100'],
      ]],
      ['p', 'When you downgrade, nothing is deleted. Projects over the new limit become read-only.'],
    ],
  },

  {
    slug: 'cloud-monitoring',
    group: 'designlang Cloud',
    title: 'Monitoring',
    summary: 'Scheduled checks, the confirm re-run, alerts and the public changelog.',
    blocks: [
      ['p', 'A monitor re-reads a URL on a schedule and tells you when its design really changes.'],
      ['h2', 'Add a monitor'],
      ['ol', [
        'Open [Monitors](/monitors), or the Monitoring tab of a project.',
        'Enter the URL, pick a project and a cadence: daily, every 3 days or weekly. Your plan sets the shortest interval.',
        'Save. The first check sets the baseline.',
      ]],
      ['h2', 'How alerts stay quiet'],
      ['ul', [
        'Differences below a visibility threshold are ignored.',
        'When something looks different, the worker reads the page again. The change is stored and alerted only if the second read agrees. The confirm re-run is free.',
        'An unchanged page stores nothing.',
        'After three failed checks in a row, the monitor shows “Can’t reach” and you get one email. After 14 days of failure it pauses.',
      ]],
      ['h2', 'Credits'],
      ['p', 'Each check costs 1 credit. If credits run out, monitors pause and you get one email. They resume when credits return on the 1st (UTC). See [pricing](/pricing).'],
      ['h2', 'Public changelog'],
      ['p', 'A project can publish its confirmed changes as a public page with an RSS feed, for clients or your own team. Each entry links to the compare view.'],
      ['h2', 'Slack and GitHub'],
      ['p', 'Send alerts to Slack and gate pull requests with Preview Gate from the [integrations page](/integrations). The Gate is covered in [GitHub Action](/docs/github-action).'],
    ],
  },

  {
    slug: 'cloud-time-machine',
    group: 'designlang Cloud',
    title: 'Time Machine',
    summary: 'Read a site’s history from the Internet Archive.',
    blocks: [
      ['p', 'The Time Machine reads up to 20 Wayback Machine captures of a page and turns each into a snapshot.'],
      ['h2', 'Run one'],
      ['ol', [
        'Open [History](/history) and enter a page address.',
        'Choose how many captures (2 to 20), a cadence (quarter, half-year or year) and optionally a year range.',
        'Review the plan. It lists the captures and the credit cost. Nothing is charged until you start.',
        'Start. The job runs in the background and the timeline fills in as captures are read.',
      ]],
      ['h2', 'Read the result'],
      ['p', 'Captures are saved in a project called “<host> history” as snapshots with the source “archive”. The timeline shows palette and type charts, the difference to the previous capture, and rebrand verdicts where a change is large. Open the compare view on any two points.'],
      ['h2', 'Cost and limits'],
      ['ul', [
        '1 credit per capture, claimed up front. Captures that could not be read are refunded when the job ends.',
        'Pro and above.',
        'Old captures can be missing styles the archive did not keep, so an early capture may show less than the site did.',
      ]],
    ],
  },

  {
    slug: 'cloud-deep-crawl',
    group: 'designlang Cloud',
    title: 'Deep Crawl',
    summary: 'Read 50 to 200 pages of one site and get a merged system and a cleanup plan.',
    blocks: [
      ['p', 'Deep Crawl is a background job that reads many pages of one site, sampled by page template.'],
      ['h2', 'Start a crawl'],
      ['ol', [
        'Open [Deep Crawl](/projects/deep) and enter the site.',
        'Choose 50 to 200 pages. The credit cost is shown before you start.',
        'Start. The job runs in the background and you can leave the page.',
      ]],
      ['h2', 'What you get'],
      ['ul', [
        'Merged tokens across the sampled pages.',
        'An inventory of buttons, cards, inputs and other components, with how many pages use each and which are one-offs.',
        'A list of places where pages disagree.',
        'Screenshots, and a cleanup plan you can download as markdown.',
      ]],
      ['h2', 'Cost and caps'],
      ['table', ['Setting', 'Value'], [
        ['Pages', '50 to 200'],
        ['Credits', '1 per 10 pages, rounded up (50 pages is 5)'],
        ['Pages sampled per template', '3'],
        ['Pages read at once', '3'],
        ['Whole job', '40 minutes'],
      ]],
      ['p', 'A job stops cleanly at the first cap it reaches and delivers what it has. Deep Crawl reads public pages only. For pages behind a login, see [pricing](/pricing) for the Agency plan.'],
    ],
  },

  {
    slug: 'cloud-competitor-watch',
    group: 'designlang Cloud',
    title: 'Competitor Watch',
    summary: 'Watch competitors daily (5 on Pro, 20 on Team, 100 on Agency) and compare your site with up to four of them side by side.',
    blocks: [
      ['p', 'Market Intel at [/intel](/intel) watches 5 competitors on Pro, 20 on Team and 100 on Agency, checked daily, with instant alerts and a Monday brief. A side-by-side watch group at /compete holds your site and up to four of them.'],
      ['h2', 'Make a group'],
      ['ol', [
        'Open [Competitor Watch](/compete) and name the group.',
        'Add your site, then up to four competitors, and mark which is yours.',
        'Open the group to see palettes, type, spacing and accessibility side by side.',
      ]],
      ['h2', 'Good to know'],
      ['ul', [
        'You can keep 3 groups. Each uses one project slot and each site uses a weekly monitor, so your plan’s limits apply.',
        'Each weekly check costs 1 credit. The confirm re-run is free.',
        'A weekly email digest says who changed what, and trend charts show direction over time.',
        'Deleting a group deletes its project.',
      ]],
    ],
  },

  {
    slug: 'cloud-agency',
    group: 'designlang Cloud',
    title: 'Agency tools and the API',
    summary: 'White-label reports, bulk runs, authenticated reads and the HTTP API.',
    blocks: [
      ['p', 'These are on the Agency plan, except the API, which starts on Pro. Open [Agency](/agency) once you are on a workspace plan.'],
      ['h2', 'White-label reports'],
      ['p', 'Turn a project into a report that carries your name instead of designlang’s. Share it by link. Add a password and the client types it once to open the report. Clients do not need an account.'],
      ['h2', 'Bulk extraction'],
      ['p', 'Paste or upload up to 100 URLs. The job reads each one, spends 1 credit per page and returns results as a CSV.'],
      ['h2', 'Reading behind a login'],
      ['p', 'Attach one credential to a project: HTTP basic auth, a cookie string or one request header. It is stored encrypted, bound to the project and its host, and sent only to that host. It never appears in logs, errors or API responses. Only read sites you are allowed to read.'],
      ['h2', 'The API'],
      ['p', 'Make a key in Settings and send it as a bearer token. `POST /api/v1/extract` reads one page for 1 credit and returns a result. Rate limits per key are 10 requests a minute on Pro, 30 on Team and 120 on Agency. A failed read returns the credit. The endpoints, errors and an OpenAPI file are on the [API reference](/docs/api).'],
      ['code', 'curl https://api.designlang.app/api/v1/extract \\\n  -H "Authorization: Bearer dla_..." \\\n  -H "Content-Type: application/json" \\\n  -d \'{"url":"https://example.com"}\''],
    ],
  },

  {
    slug: 'cloud-teams',
    group: 'designlang Cloud',
    title: 'Workspaces and roles',
    summary: 'Share projects, credits and comments with your team.',
    blocks: [
      ['p', 'Team and Agency belong to a workspace, not to one person. Everyone in a workspace draws on one pool of credits.'],
      ['table', ['Role', 'Can'], [
        ['Viewer', 'Read projects, snapshots and comments.'],
        ['Editor', 'Also save snapshots, run sites, manage monitors, comment and set baselines.'],
        ['Admin', 'Also invite people, publish changelogs and manage Brand Context tokens.'],
        ['Owner', 'Also handle billing and hand the workspace to someone else.'],
      ]],
      ['ul', [
        `Team has ${PLANS.team.seats} seats and ${n(PLANS.team.credits)} shared credits a month. Agency has ${PLANS.agency.seats} seats and ${n(PLANS.agency.credits)}.`,
        'An open invite holds a seat until it is accepted or revoked.',
        'Anyone can leave. Comments support @mentions on snapshots, tokens and components.',
      ]],
      ['p', 'Manage people on the [workspace page](/workspace).'],
    ],
  },

  {
    slug: 'verify',
    group: 'Connect your tools',
    title: 'Verify & Fix',
    summary: 'Let Claude Code or Cursor check every screen it builds against your brand, and fix what drifted.',
    blocks: [
      ['p', 'Verify & Fix closes the loop on AI-built UI. Your editor builds a screen, then calls the `verify_ui` tool. designlang renders the page at 390, 768 and 1280px (and in dark mode when it has one), checks it against your confirmed brand and returns pass or fail, an on-brand score, a generic-look score and every drift with the expected and actual value. The editor fixes what drifted and checks again until it passes. localhost works.'],
      ['h2', 'Get your brand token'],
      ['ol', [
        `Confirm your brand at [app.designlang.app/brand](${BRAND}): designlang reads your site, and you check the colours, type and spacing it found.`,
        'Copy the brand token and the brand id shown there. The token lets the local server read your confirmed brand; keep it out of git.',
      ]],
      ['h2', 'Set it up in Claude Code'],
      ['code', 'claude mcp add designlang -e DESIGNLANG_BRAND_TOKEN=<token> -- npx -y designlang mcp'],
      ['h2', 'Set it up in Cursor or another MCP client'],
      ['p', 'Add the server to `.cursor/mcp.json` (or your client’s MCP config):'],
      ['code', VERIFY_MCP_JSON],
      ['h2', 'Tell the editor to use it'],
      ['p', 'Add one line to your rules file (`CLAUDE.md`, `AGENTS.md` or a Cursor rule) so the editor checks its own work:'],
      ['code', 'After building or changing a screen, call verify_ui with the page url and brand "<your brand id>". Fix every issue it reports and call it again until it passes.'],
      ['h2', 'From the command line'],
      ['p', 'The same check runs in a terminal or CI. It exits 1 on drift, so it can fail a build. `--brand` also takes a DESIGN.md or tokens file.'],
      ['code', 'npx designlang verify-ui <url> --brand <id>'],
      ['h2', 'On pull requests'],
      ['p', `To check every pull request against the same brand, set up PR checks at [app.designlang.app/guard](${GUARD}).`],
    ],
  },

  {
    slug: 'mcp',
    group: 'Connect your tools',
    title: 'MCP setup',
    summary: 'Connect Claude Code, Cursor or any MCP client to designlang, locally or hosted.',
    blocks: [
      ['p', 'designlang speaks the Model Context Protocol in two ways. A local server comes with the free CLI. The hosted Brand Context server serves a saved project over HTTP.'],
      ['h2', 'Local (free)'],
      ['p', 'The local server exposes your latest extraction as resources and tools over stdio. Run an extraction first, then add the server.'],
      ['code', 'npx designlang stripe.com\nclaude mcp add designlang -- npx designlang mcp'],
      ['p', 'For Cursor or another client, use a stdio entry that runs `npx designlang mcp`. The server reads the extraction from `./design-extract-output`, or the folder you pass with `--output-dir`.'],
      ['h2', 'Hosted Brand Context'],
      ['ol', [
        `Open a saved project in [your projects](${PROJECTS}) and go to Connect.`,
        'Create a token. It starts with `dlk_` and is shown once.',
        'Copy the command for your client.',
      ]],
      ['code', 'claude mcp add --transport http designlang https://designlang.app/api/mcp \\\n  --header "Authorization: Bearer dlk_YOUR_TOKEN"'],
      ['p', 'The Connect tab shows the exact URL for your deployment, and ready snippets for Cursor and for a shared `.mcp.json` that reads the token from `DESIGNLANG_KEY`, so a committed file holds no secret.'],
      ['h3', 'Tools'],
      ['table', ['Tool', 'What it does'], [
        ['`get_brand_rules`', 'Rules for writing UI with this system.'],
        ['`get_design_md`', 'Colour, type, scales and motion as DESIGN.md.'],
        ['`get_snapshot_info`', 'Which snapshot is being served.'],
        ['`find_nearest_token`', 'The closest token to a value you give.'],
        ['`check_code`', 'Lint a piece of code against the system.'],
        ['`verify_ui`', 'Render a page and list every drift from your confirmed brand, with a fix. See [Verify & Fix](/docs/verify).'],
      ]],
      ['p', 'Each key is limited to 60 requests a minute. Revoke a token from the project at any time.'],
      ['h2', 'Brand Check in CI'],
      ['p', 'Lint files on your own machine against a saved project, without sending your code anywhere:'],
      ['code', 'DESIGNLANG_KEY=<your project key> npx designlang check src --context https://designlang.app'],
    ],
  },

  {
    slug: 'github-action',
    group: 'Connect your tools',
    title: 'GitHub Action (Preview Gate)',
    summary: 'Diff the design of every preview deploy and comment on the pull request.',
    blocks: [
      ['p', 'Preview Gate reads a pull request’s preview deploy, diffs its tokens against a baseline, checks contrast and Brand Check on the changed files, and posts one comment. It can fail the check on severity.'],
      ['h2', 'Set up'],
      ['ol', [
        `Pick a baseline: a committed tokens file (\`baseline\`), or a saved project. For a project, open it in [your projects](${PROJECTS}), create a key on its Connect tab and store it as the repository secret \`DESIGNLANG_KEY\`.`,
        'Add the workflow below. It waits for the preview, then runs the action.',
      ]],
      ['code', `name: Preview Gate\non:\n  pull_request:\n    paths: [\'src/**\', \'app/**\', \'**/*.css\', \'tailwind.config.*\']\npermissions:\n  contents: read\n  pull-requests: write\njobs:\n  gate:\n    runs-on: ubuntu-latest\n    steps:\n      - uses: actions/checkout@v4\n      - uses: actions/setup-node@v4\n        with: { node-version: \'22\' }\n      - uses: Manavarya09/design-extract/github-action@v${cliReference.version}\n        with:\n          preview-url: \${{ steps.preview.outputs.url }}\n          designlang-key: \${{ secrets.DESIGNLANG_KEY }}\n          fail-on: major`],
      ['p', `Add a step before it that exposes your host’s preview URL as \`steps.preview.outputs.url\`. The [integrations page](${APP_ORIGIN}/integrations) has the full workflow, with a Vercel wait step.`],
      ['h2', 'Inputs that matter'],
      ['table', ['Input', 'Default', 'Meaning'], [
        ['`preview-url`', '', 'The preview deploy to read.'],
        ['`baseline`', '', 'Path to a committed DTCG tokens file. Wins over the key.'],
        ['`designlang-key`', '', 'A `dlk_` token. Fetches the project’s latest snapshot as the baseline.'],
        ['`extract`', 'local', '`local` reads the preview in the runner for free. `hosted` uses the API for 1 credit.'],
        ['`fail-on`', 'none', 'Fail at this token-drift severity: none, patch, minor or major.'],
        ['`fail-on-a11y`', 'false', 'Fail when a contrast pair that passed AA now fails.'],
        ['`fail-on-brand`', 'none', 'Fail on Brand Check findings: none, error or warn.'],
        ['`comment`', 'true', 'Post or update the pull request comment.'],
      ]],
      ['p', 'Outputs are `result`, `changed-count`, `severity`, `a11y-regressions`, `brand-errors` and `version`.'],
    ],
  },

  {
    slug: 'figma-plugin',
    group: 'Connect your tools',
    title: 'Figma plugin',
    summary: 'Sync a saved project into Figma variables and styles.',
    blocks: [
      ['p', 'The plugin turns a saved project into Figma variables, text styles and effect styles. It runs inside your file, so it does not need Figma’s Variables REST API, which is limited to Enterprise plans.'],
      ['h2', 'What it creates'],
      ['ul', [
        'Two collections: designlang Primitives and designlang Semantic. Semantic variables are real aliases of the primitives.',
        'Light and dark modes, when you pick a dark-mode snapshot. Figma’s free plan allows one mode per collection, and the plugin says so and skips dark.',
        'Text styles from type tokens and effect styles from shadows, named `designlang/...`.',
        'Re-syncing updates by name in place, with no duplicates.',
      ]],
      ['h2', 'Set up'],
      ['ol', [
        `Open your project in [your projects](${PROJECTS}) and create a context key on its Connect tab.`,
        'In Figma, choose Plugins, Development, Import plugin from manifest, and select `figma-plugin/manifest.json` from the [repository](https://github.com/Manavarya09/design-extract/tree/main/figma-plugin).',
        'Run the plugin, paste the key and press Add project.',
        'Pick a snapshot and press Sync to Figma.',
      ]],
      ['callout', 'Keys on Pro can follow the latest snapshot and let you pick snapshots. Free keys are pinned to one. The key stays in your Figma install and is sent only to api.designlang.app.', 'note'],
      ['p', 'The plugin is loaded from the repository today. It is not on the Figma Community yet.'],
    ],
  },

  {
    slug: 'chrome-extension',
    group: 'Connect your tools',
    title: 'Chrome extension',
    summary: 'Preview any site from the toolbar and save it to your projects.',
    blocks: [
      ['p', 'The extension shows a site’s palette, fonts and a few tokens from the toolbar, then saves it to your projects with one click.'],
      ['ul', [
        'The preview runs in your browser and sends nothing out.',
        'Save sends the address to designlang, which reads the page with the full engine, spends 1 credit and adds a snapshot. A failed read or an unchanged page costs nothing.',
        'Permissions are minimal: the active tab when you open the popup, local storage for your key, and api.designlang.app.',
      ]],
      ['h2', 'Install'],
      ['ol', [
        'Make a key on the [extension page](/extension). It starts with `dlx_`, is shown once, and can only save sites.',
        'Open `chrome://extensions`, switch on Developer mode and choose Load unpacked.',
        'Pick the `chrome-extension` folder from the [repository](https://github.com/Manavarya09/design-extract/tree/main/chrome-extension).',
        'Pin the extension, open its popup and paste the key.',
      ]],
      ['p', 'A Chrome Web Store listing is coming. Until then it loads unpacked. It works in Chrome, Edge, Brave and Arc.'],
    ],
  },

  {
    slug: 'billing',
    group: 'Account',
    title: 'Billing and credits FAQ',
    summary: 'What a credit buys, what the plans include, and how cancelling works.',
    blocks: [
      ['h2', 'Plans'],
      ['table', ['Plan', 'Price', 'Credits a month', 'Seats'], [
        ['Free', PLANS.free.price, `${FREE_RUNS} runs in total`, '1'],
        ...['pro', 'team', 'agency'].map((k) => {
          const p = PLANS[k];
          return [p.name, `${p.from ? 'From ' : ''}${p.price} a month or ${p.yearlyPrice} a year, plus tax`, `${n(p.credits)}${p.seats > 1 ? ', shared' : ''}`, String(p.seats)];
        }),
        ['Enterprise', 'On request', 'Custom', 'Custom'],
      ]],
      ['p', 'The CLI is free on every plan, with every feature, on your own machine. The [pricing page](/pricing) is the source of truth if these numbers change.'],
      ['h2', 'What costs a credit?'],
      ['table', ['Action', 'Credits'], [
        ['A website extraction, motion or studio run', '1'],
        ['A monitor check', '1 (the confirm re-run is free)'],
        ['A Time Machine capture', '1 each'],
        ['A Deep Crawl', '1 per 10 pages, rounded up'],
        ['A bulk, API or Chrome extension read', '1 per page'],
        ['Downloading or sharing a result you already have', 'Free'],
      ]],
      ['h2', 'When do credits reset?'],
      ['p', 'On the 1st of each month (UTC). Unused credits do not roll over. A run that fails to deliver a result returns its credit.'],
      ['h2', 'What happens at zero?'],
      ['p', 'Monitors pause and you get one email. Manual runs are refused until the next reset or an upgrade. Nothing is deleted.'],
      ['h2', 'Can I cancel?'],
      ['p', 'Any time. Pro from your account page, Team and Agency from the workspace page. You keep the plan until the end of the period you paid for. After that, projects over the free limit become read-only and monitors pause. Data is never deleted on downgrade.'],
      ['h2', 'Who takes payment?'],
      ['p', 'Dodo Payments, the merchant of record. They take the payment, handle sales tax and GST, and send the receipt. designlang never sees your card details.'],
      ['h2', 'Yearly billing'],
      ['p', `Yearly costs less than twelve months: Pro is ${PLAN.yearlyPrice} a year (${PLAN.yearlyNote}).`],
    ],
  },
];

// The public site documents the free CLI and its integrations only.
const HIDDEN_GROUPS = new Set(['designlang Cloud', 'Account']);
const HIDDEN_SLUGS = new Set(['chrome-extension']);
export const DOCS = ALL_DOCS
  .filter((d) => !HIDDEN_GROUPS.has(d.group) && !HIDDEN_SLUGS.has(d.slug))
  .map((d) => ({ ...d, blocks: publicBlocks(d.blocks) }));


export function getDoc(slug) {
  return DOCS.find((d) => d.slug === slug) || null;
}

export function docsByGroup() {
  return DOC_GROUPS.map((g) => ({ group: g, docs: DOCS.filter((d) => d.group === g) })).filter((x) => x.docs.length);
}

// Entries that live elsewhere but belong in the sidebar and in search.
export const EXTERNAL_DOCS = [];
