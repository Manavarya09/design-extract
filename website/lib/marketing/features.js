// The flagship feature pages at /features/<slug>. Plain data, so the pages,
// the sitemap, the search index and llms.txt all read one source.
//
// Every claim here is taken from the shipped code or the plans in docs/plans.
// Features with status 'planned' are described as planned, with no date, and
// say what the free CLI already does today.

export const FEATURE_ORDER = [
  'time-machine', 'design-debt', 'monitoring', 'brand-context',
  'deep-crawl', 'verified-clone', 'competitor-watch', 'agency',
];

export const FEATURES = {
  'time-machine': {
    slug: 'time-machine',
    name: 'Time Machine',
    tone: 'purple',
    status: 'live',
    plan: 'Pro',
    title: 'Design Time Machine: how a site’s design changed over the years',
    summary: 'Read a site’s design system from the Internet Archive and see every rebrand on a timeline.',
    h1: ['See how a brand’s design ', 'changed', ' over time'],
    lede: 'Pick a page and designlang reads up to 20 of its Wayback Machine captures, one per quarter or per year. Each capture becomes a snapshot you can compare, so you can watch the palette, the type and the spacing move.',
    facts: [['2 to 20', 'captures per run'], ['1 credit', 'per capture'], ['Pro', 'plan and above']],
    how: [
      ['Pick a page and a range', 'Enter an address such as stripe.com. designlang asks the Internet Archive’s CDX index which captures exist, and shows the plan and the credit cost before anything is charged.'],
      ['Read each capture', 'The worker loads each archived page, strips the Wayback toolbar and extracts palette, type and spacing from it. Captures that cannot be read are refunded when the job ends.'],
      ['Browse the timeline', 'Every capture is saved as an ordinary Vault snapshot in a project called “<host> history”. Palette and type charts show the drift, and rebrand verdicts mark the big jumps.'],
      ['Compare and share', 'Open the compare view on any two points, or copy a share link for a client or a post.'],
    ],
    uses: [
      ['Brand research', 'Show a client how a competitor’s identity moved over a decade before you pitch a refresh.'],
      ['Case studies', 'Turn “before and after the rebrand” into a link with real tokens behind it.'],
      ['Inherited sites', 'Find out when a site’s palette last made sense, and which release broke it.'],
    ],
    caveats: 'The archive decides what exists. Old captures can be missing styles or scripts, so an early capture may show less than the live site did. designlang reads what the archive kept.',
    faq: [
      ['Where does the history come from?', 'From the Internet Archive’s Wayback Machine, through its public CDX index. designlang sends polite, rate-limited requests and caches the capture list for a day.'],
      ['How many credits does a run use?', 'One credit per capture, claimed up front. You choose between 2 and 20 captures. Any capture that could not be read is refunded when the job finishes.'],
      ['Can I see a site that blocks the archive?', 'No. If the archive holds no captures of a page, there is nothing to read. The plan step tells you that before you spend credits.'],
      ['Can I use the snapshots like any others?', 'Yes. Archive snapshots are saved to the Vault with the source “archive”, so compare, tokens and share links all work on them.'],
    ],
    docs: 'cloud-time-machine',
    cta: { label: 'Open the Time Machine', href: '/history' },
  },

  'design-debt': {
    slug: 'design-debt',
    name: 'Design Debt Score',
    tone: 'lime',
    status: 'planned',
    plan: 'Planned for Pro',
    title: 'Design Debt Score: how much of your CSS is really your design system',
    summary: 'Planned: a 0 to 100 score for how much rendered styling resolves to a design token, with a ranked fix list.',
    h1: ['What share of your CSS is really your ', 'design system', '?'],
    lede: 'This feature is planned and is not available yet. The idea: compare the tokens a site declares with the values it actually paints, then turn the gap into one number, a ranked fix list and a trend line.',
    facts: [['Planned', 'not shipped yet'], ['0 to 100', 'intended score'], ['CLI today', 'semantic variable roles']],
    how: [
      ['Declared against painted', 'Read the tokens the site declares as CSS variables and compare them with the computed colours, spacing, radii and type on the page.'],
      ['Score each category', 'Report the share of values that resolve to a token, per category, plus a hardcoded value inventory.'],
      ['Find near-duplicates', 'Group values that sit within a small colour distance of each other, such as many greys that could be six.'],
      ['Rank the fixes', 'List merges and replacements by how many elements they touch, and track the score in the Vault over time.'],
    ],
    uses: [
      ['Design system teams', 'Put a number on adoption instead of arguing about it.'],
      ['Agencies', 'Open an audit with a score and a plan for the first month.'],
      ['Engineering leads', 'Watch the score in a monitor and catch a regression the week it lands.'],
    ],
    caveats: 'Nothing on this page is a shipped promise. Today the free CLI already resolves semantic variable roles (alias chains, shadcn HSL triplets, dark pairs) and lints code with designlang check. The score, the plan and the history are not built.',
    faq: [
      ['Can I use the Design Debt Score now?', 'No. It is planned. The raw material exists in the open CLI: semantic variable roles, and designlang check, which flags hardcoded or off-palette colours, spacing, radii and fonts in code.'],
      ['What will it cost?', 'Not decided. Credit costs are set when a feature ships, and the pricing page shows the current plans.'],
      ['Will it change my code?', 'The first version is a report. A cleanup pull request is a later idea, and only for repositories you own.'],
      ['How will you avoid a made-up number?', 'The score will be a published formula over measured values, and each part will link to the values behind it.'],
    ],
    docs: 'cli-reference',
    cta: { label: 'Try the CLI check today', href: '/docs/cli-reference#check' },
  },

  monitoring: {
    slug: 'monitoring',
    name: 'Monitoring',
    tone: 'white',
    status: 'live',
    plan: 'Pro',
    title: 'Design monitoring: get an alert when a site’s design really changes',
    summary: 'Scheduled checks that email you only when a confirmed design change happens.',
    h1: ['Know when a site’s design ', 'changes', ' for real'],
    lede: 'Add a URL to a project and designlang re-reads it daily, every three days or weekly. It stores a new snapshot and emails you only when a change survives a second look, so measurement noise does not wake you up.',
    facts: [['Daily', 'to weekly checks'], ['10 / 25 / 100', 'monitors on Pro / Team / Agency'], ['1 credit', 'per check']],
    how: [
      ['Add a monitor', 'Pick a project, a URL and a cadence. The address is checked for safety again each time a scheduled run starts, not only when you create the monitor.'],
      ['Check and compare', 'The worker reads the page and compares it with the last snapshot in OKLab colour space, with thresholds that ignore tiny shifts.'],
      ['Confirm before alerting', 'If something looks different, the worker runs the page again. The confirm re-run is free to you. Only a change both reads agree on is stored and alerted.'],
      ['Read the alert', 'The email names the change in roles, such as “primary colour changed”, and links to the compare view. Alerts are batched, and Slack is available on the integrations page.'],
    ],
    uses: [
      ['Your own production site', 'Catch a stray stylesheet or a token that drifted from the design system.'],
      ['Client sites', 'Know when someone else edits a site you maintain.'],
      ['Competitors', 'Watch a launch page without opening it every week.'],
    ],
    caveats: 'A monitor checks the public page a visitor gets. Sites that block automated browsers can stop a monitor. After repeated failures it shows “Can’t reach” and you get one email, not one per attempt.',
    faq: [
      ['How do you avoid false alerts?', 'Two things: thresholds that ignore sub-visible differences, and a confirm re-run that must agree before anything is stored or sent.'],
      ['What happens if my credits run out?', 'Monitors pause with a quota status and you get one email. Data is never deleted, and checks resume when credits return on the 1st (UTC).'],
      ['How often can a monitor run?', 'Daily, every three days or weekly. The shortest interval your plan allows is shown when you create the monitor.'],
      ['Can I publish the changes?', 'Yes. A project can publish a public changelog with an RSS feed, generated from confirmed changes.'],
    ],
    docs: 'cloud-monitoring',
    cta: { label: 'Add a monitor', href: '/monitors' },
  },

  'brand-context': {
    slug: 'brand-context',
    name: 'Brand Context',
    tone: 'navy',
    status: 'live',
    plan: 'Pro',
    title: 'Brand Context: a hosted MCP server for your design system',
    summary: 'Serve a saved project’s tokens and rules to Claude Code, Cursor and any MCP client, and check code against them.',
    h1: ['Give your AI editor the real ', 'brand rules', ''],
    lede: 'A saved project becomes a hosted MCP server. Your agent reads the current tokens and rules instead of guessing hex values, and Brand Check lints the code it writes against the same system.',
    facts: [['5', 'tools over HTTP'], ['60 / min', 'per key'], ['Free', 'CLI check stays local']],
    how: [
      ['Save a project', 'Capture a site into the Vault. The newest snapshot, or one you pin, is what gets served.'],
      ['Make a token', 'Open the project’s Connect tab and create a token. It is shown once and sent as a bearer header, never in the URL.'],
      ['Paste one line', 'Copy the command for Claude Code, a Cursor config, or a shared .mcp.json that reads the token from your environment.'],
      ['Build and check', 'The agent calls get_brand_rules, get_design_md, find_nearest_token and check_code. In CI, designlang check lints files on your machine against the project.'],
    ],
    uses: [
      ['Building on a client brand', 'Stop agents inventing near-miss blues.'],
      ['Design system rollouts', 'Make the agent’s default the system, not the previous sprint’s copy-paste.'],
      ['Code review', 'Run Brand Check on a branch and see each off-token value with its nearest token.'],
    ],
    caveats: 'The server serves what was extracted from a live site: the system as it renders, not a hand-curated one. With the CLI check and --context, your source code stays on your machine.',
    faq: [
      ['Which tools does the server expose?', 'get_brand_rules, get_design_md, get_snapshot_info, find_nearest_token and check_code, plus resources for the brand rules, DESIGN.md and snapshot info.'],
      ['Is there a free version?', 'The open CLI ships a local MCP server (designlang mcp) and designlang check, both free. The hosted server adds a saved, versioned project and a revocable token.'],
      ['Where does the token go?', 'In the Authorization header. The setup snippet for shared files references an environment variable so a committed .mcp.json holds no secret.'],
      ['Can I revoke access?', 'Yes. Tokens can be revoked from the project. In a workspace, admins and owners create and revoke them.'],
    ],
    docs: 'mcp',
    cta: { label: 'Set up Brand Context', href: '/docs/mcp' },
  },

  'deep-crawl': {
    slug: 'deep-crawl',
    name: 'Deep Crawl',
    tone: 'lime',
    status: 'live',
    plan: 'Pro',
    title: 'Deep Crawl: read 50 to 200 pages and see the whole design system',
    summary: 'A background job that samples a site by page template and returns one merged system, an inventory and a cleanup plan.',
    h1: ['Read the whole site, not just the ', 'homepage', ''],
    lede: 'Deep Crawl discovers a site’s pages, groups them by template and samples each group. You get merged tokens, a component inventory, the places where pages disagree, and a markdown cleanup plan.',
    facts: [['50 to 200', 'pages per crawl'], ['1 credit', 'per 10 pages'], ['3 per template', 'pages sampled']],
    how: [
      ['Discover', 'Sitemaps and same-origin links give a list of pages. Every redirect is checked again for safety.'],
      ['Group by template', 'Pages are probed and hashed by structure, so a thousand product pages count once, not a thousand times.'],
      ['Extract in parallel', 'Three pages are read at a time, with hard caps on time, bytes and requests. A job stops cleanly at the first cap and delivers what it has.'],
      ['Report', 'You get merged tokens, clusters of buttons, cards and inputs with their one-offs, a list of inconsistencies, screenshots and a cleanup plan in markdown.'],
    ],
    uses: [
      ['Audits', 'Start an engagement with the real inventory instead of a spreadsheet.'],
      ['Redesign scoping', 'See how many button styles exist before promising to unify them.'],
      ['Consistency checks', 'Find the pages that stopped following the system.'],
    ],
    caveats: 'Deep Crawl reads public pages and does not log in. A job is capped at 40 minutes and 96 MB of probes and screenshots, and the report says where it stopped.',
    faq: [
      ['What does it cost?', 'One credit per 10 pages, rounded up. A 50-page crawl is 5 credits and a 200-page crawl is 20.'],
      ['Does it read every page?', 'No. It samples up to three pages per shared template, which is why 200 pages can describe a much larger site.'],
      ['Can I read pages behind a login?', 'Not in Deep Crawl. Authenticated reads are an Agency feature, and the CLI accepts cookies on your own machine.'],
      ['Where do the results go?', 'To a Vault snapshot of kind “deep” and a report page, with the cleanup plan as a markdown download.'],
    ],
    docs: 'cloud-deep-crawl',
    cta: { label: 'Start a Deep Crawl', href: '/projects/deep' },
  },

  'verified-clone': {
    slug: 'verified-clone',
    name: 'Verified Clone',
    tone: 'purple',
    status: 'planned',
    plan: 'Planned for Pro',
    title: 'Verified Clone: a UI kit that arrives with a fidelity score',
    summary: 'Planned: generate, re-render, repair and score a clone. The scoring tools exist today in the free CLI.',
    h1: ['A clone that comes with a ', 'fidelity score', ''],
    lede: 'The hosted version is planned and is not available yet. The measuring part already works in the open CLI: designlang verify rebuilds components from tokens and pixel-diffs them, and designlang fidelity scores any clone from 0 to 100.',
    facts: [['Planned', 'hosted loop'], ['0 to 100', 'fidelity score in the CLI'], ['MIT', 'verify and fidelity']],
    how: [
      ['Extract', 'Read the source page’s tokens and components, as designlang does today.'],
      ['Generate', 'Build a starter from the tokens. designlang clone already writes a Next.js starter.'],
      ['Render and compare', 'Pixel-diff the result against the source and compare motion. designlang fidelity does this today and prints a ranked correction plan.'],
      ['Repair and score', 'Planned: feed the failing regions back, repeat for a few rounds, and keep the score honest.'],
    ],
    uses: [
      ['Prototypes', 'Know how close a starting point really is before building on it.'],
      ['Migrations', 'Check a rebuilt page against the old one.'],
      ['Handoff', 'Attach a number to “matches the site”.'],
    ],
    caveats: 'Only the score is promised. Independent benchmarks say clone tools are not pixel-accurate, so the plan is to show the measured number, not a claim of perfection. The first scope is one page with static content and no login.',
    faq: [
      ['What works today?', 'In the CLI: clone (a Next.js starter), verify (rebuild components and pixel-diff them, with a 0 to 100 score) and fidelity (score a clone with a letter grade and a correction plan).'],
      ['What is planned?', 'A hosted loop that generates, renders, repairs and scores, saved to the Vault.'],
      ['When does it ship?', 'There is no date. It ships when the score is honest.'],
      ['Will it cost credits?', 'Probably more than a plain extraction, since each round renders the page. The price will be shown before you run it.'],
    ],
    docs: 'cli-reference',
    cta: { label: 'See verify in the CLI reference', href: '/docs/cli-reference#verify' },
  },

  'competitor-watch': {
    slug: 'competitor-watch',
    name: 'Competitor Watch',
    tone: 'grey',
    status: 'live',
    plan: 'Pro',
    title: 'Competitor Watch: your site next to up to four competitors',
    summary: 'Compare palettes, type, spacing and accessibility side by side, with a weekly digest and trend charts.',
    h1: ['Watch four competitors without ', 'visiting', ' them'],
    lede: 'Make a group with your site and up to four others. designlang keeps a weekly snapshot of each, shows them side by side, and emails a digest of who changed what.',
    facts: [['5', 'sites per group'], ['3', 'groups per account'], ['Weekly', 'checks and digest']],
    how: [
      ['Make a group', 'Name it, add your site and up to four others, and mark each as yours or a competitor. A group uses one Vault project.'],
      ['Weekly snapshots', 'Each site gets a weekly monitor, so history starts building at once.'],
      ['Compare side by side', 'Palettes, type, spacing and accessibility sit in one view, so you can see who is closest to you and who just moved.'],
      ['Get the digest', 'A weekly email lists who changed what, and trend charts show where each site is heading.'],
    ],
    uses: [
      ['Positioning', 'Check whether you still look different from the field.'],
      ['Launch tracking', 'Learn that a rival rebranded the week it happens.'],
      ['Client reporting', 'Send a one-page picture of the category.'],
    ],
    caveats: 'Competitor Watch reads public pages the way any visitor sees them and compares design signals only, not traffic or content. Each group uses a project slot and each site a monitor, so your plan’s limits apply.',
    faq: [
      ['How many competitors can I add?', 'A group holds five sites in total: your own plus four others. You can keep three groups.'],
      ['Does it use credits?', 'Each weekly check costs one credit, like any monitor. The confirm re-run is free.'],
      ['Is the data private?', 'Yes. Groups and snapshots belong to your account or workspace, and share links are opt-in.'],
      ['Can my team see it?', 'On Team and Agency, workspace members can open groups according to their role.'],
    ],
    docs: 'cloud-competitor-watch',
    cta: { label: 'Start a watch group', href: '/compete' },
  },

  agency: {
    slug: 'agency',
    name: 'Agency',
    tone: 'white',
    status: 'live',
    plan: 'Agency',
    title: 'designlang for agencies: white-label reports, bulk runs and an API',
    summary: 'Client-ready brand reports under your own name, bulk extraction, authenticated crawling and an HTTP API.',
    h1: ['Deliver the audit under ', 'your name', ''],
    lede: 'The Agency plan is built for people who read other people’s sites for a living. Put your name on the brand report, run a client’s whole list at once, read staging sites behind a login, and call it all from your own tools.',
    facts: [['$79', 'per month, 15 seats'], ['3,500', 'shared credits a month'], ['100', 'URLs per bulk run']],
    how: [
      ['Brand your reports', 'White-label reports carry your name. Send the link, or protect it with a password the client types.'],
      ['Run a list', 'Paste or upload up to 100 URLs. The bulk job extracts each one and returns a CSV of results.'],
      ['Read behind a login', 'Attach one credential to a project: basic auth, a cookie string or a request header. It is stored encrypted and only sent to that project’s host.'],
      ['Call the API', 'Make a key and POST to /api/v1/extract. Rate limits are 10 requests a minute on Pro, 30 on Team and 120 on Agency.'],
    ],
    uses: [
      ['Pitches', 'Open with a branded read of the prospect’s own site.'],
      ['Portfolio audits', 'Run every client’s homepage monthly and keep the CSV.'],
      ['Internal tools', 'Pull tokens into a design ops dashboard through the API.'],
    ],
    caveats: 'White-label reports, bulk extraction and authenticated crawling are Agency-plan features. The API starts on Pro. Only read sites you have permission to read.',
    faq: [
      ['What is on Agency that is not on Team?', 'White-label reports, bulk extraction, authenticated crawling and the highest API rate. Agency also has 15 seats and 3,500 shared credits against Team’s 5 and 1,000.'],
      ['How are credits shared?', 'A workspace has one pool. Everyone in it draws on it, and an open invite holds a seat until it is accepted or revoked.'],
      ['Is the API stable?', 'It is versioned under /api/v1 and described by an OpenAPI file. The API reference lists the endpoints and error codes.'],
      ['Do clients need an account?', 'No. Clients open the report link, and enter the password if you set one.'],
    ],
    docs: 'cloud-agency',
    cta: { label: 'See Agency pricing', href: '/pricing' },
  },
};

export function featureList() {
  return FEATURE_ORDER.map((slug) => FEATURES[slug]);
}

export function getFeature(slug) {
  return FEATURES[slug] || null;
}
