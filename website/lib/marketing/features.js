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
    title: 'Design Time Machine: how a site’s design changed over the years',
    summary: 'Read a site’s design system from the Internet Archive and see every rebrand on a timeline.',
    h1: ['See how a brand’s design ', 'changed', ' over time'],
    lede: 'Pick a page and designlang reads up to 20 of its Wayback Machine captures, one per quarter or per year. Each capture becomes a snapshot you can compare, so you can watch the palette, the type and the spacing move.',
    facts: [['2 to 20', 'captures per run'], ['Quarter to year', 'between captures'], ['Free', 'with a Google account']],
    how: [
      ['Pick a page and a range', 'Enter an address such as stripe.com. designlang asks the Internet Archive’s CDX index which captures exist, and lists them before the run starts.'],
      ['Read each capture', 'The worker loads each archived page, strips the Wayback toolbar and extracts palette, type and spacing from it.'],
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
      ['What does a run cost?', 'Nothing. The Time Machine is free with a Google account, with a daily limit. You choose between 2 and 20 captures per run.'],
      ['Can I see a site that blocks the archive?', 'No. If the archive holds no captures of a page, there is nothing to read. The capture list shows that before the run starts.'],
      ['Can I use the snapshots like any others?', 'Yes. Archive snapshots are saved to the Vault with the source “archive”, so compare, tokens and share links all work on them.'],
    ],
    docs: 'cloud-time-machine',
    cta: { label: 'Open the Time Machine', href: '/history' },
  },

  'design-debt': {
    slug: 'design-debt',
    name: 'Design Debt Score',
    tone: 'lime',
    status: 'live',
    title: 'Design Debt Score: how much of your CSS is really your design system',
    summary: 'A 0 to 100 score for how much of a site’s styling resolves to a design token, with a ranked fix list and a trend line.',
    h1: ['What share of your CSS is really your ', 'design system', '?'],
    lede: 'Give designlang a URL and it reads the page and its stylesheets, compares the tokens that are declared with the values that are painted, and returns one score out of 100, a ranked consolidation plan and a trend line.',
    facts: [['0 to 100', 'score and grade'], ['Free', 'on the website, with a daily limit'], ['Free', 'in the CLI']],
    how: [
      ['Declared against painted', 'designlang reads the CSS variables a site declares and the colours, spacing, radii and type values its rules actually use.'],
      ['Score each category', 'The score covers token coverage per category, near-duplicate values and hotspots, and lists the hardcoded values behind each part.'],
      ['Rank the fixes', 'Merges and replacements are listed by how many rules they touch, with a before and after estimate of the score.'],
      ['Track it', 'When you are signed in, every score is kept in your account so the trend shows when a regression lands. A project tab and a report page share the same data.'],
    ],
    uses: [
      ['Design system teams', 'Put a number on adoption instead of arguing about it.'],
      ['Agencies', 'Open an audit with a score and a plan for the first month.'],
      ['Engineering leads', 'Re-scan after a release and see whether the score moved.'],
    ],
    caveats: 'The score reads stylesheets and the HTML it can reach from a public address, not code behind a login. Saved history, report pages and the cleanup pull request need a Google account. A pull request is a draft on a repository you connect, and nothing is merged for you.',
    faq: [
      ['Can I use the Design Debt Score now?', 'Yes. Run designlang debt <url> in the free CLI, or open /debt on the website, which is free with a daily limit.'],
      ['What does signing in add?', 'Saved scores with a trend, report pages you can send, a project tab, and a draft pull request that applies the consolidation plan to a connected GitHub repository. It is free with a Google account.'],
      ['Will it change my code?', 'Only if you ask for a pull request. It opens a draft for you to review, and repository tokens are stored encrypted.'],
      ['How do you avoid a made-up number?', 'The score is a formula over measured values, and each part lists the values behind it.'],
    ],
    docs: 'cli-reference',
    cta: { label: 'Score a site', href: '/debt' },
  },

  monitoring: {
    slug: 'monitoring',
    name: 'Monitoring',
    tone: 'white',
    status: 'live',
    title: 'Design monitoring: get an alert when a site’s design really changes',
    summary: 'Scheduled checks that email you only when a confirmed design change happens.',
    h1: ['Know when a site’s design ', 'changes', ' for real'],
    lede: 'Add a URL to a project and designlang re-reads it daily, every three days or weekly. It stores a new snapshot and emails you only when a change survives a second look, so measurement noise does not wake you up.',
    facts: [['Daily', 'to weekly checks'], ['2 reads', 'must agree before an alert'], ['Free', 'with a Google account']],
    how: [
      ['Add a monitor', 'Pick a project, a URL and a cadence. The address is checked for safety again each time a scheduled run starts, not only when you create the monitor.'],
      ['Check and compare', 'The worker reads the page and compares it with the last snapshot in OKLab colour space, with thresholds that ignore tiny shifts.'],
      ['Confirm before alerting', 'If something looks different, the worker runs the page again. Only a change both reads agree on is stored and alerted.'],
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
      ['What does it cost?', 'Nothing. Monitoring is free with a Google account, with a daily limit.'],
      ['How often can a monitor run?', 'Daily, every three days or weekly. You pick the interval when you create the monitor.'],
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
      ['Is it free?', 'Yes. The open CLI ships a local MCP server (designlang mcp) and designlang check, with no account. The hosted server adds a saved, versioned project and a revocable token, and is free with a Google account.'],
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
    title: 'Deep Crawl: read 50 to 200 pages and see the whole design system',
    summary: 'A background job that samples a site by page template and returns one merged system, an inventory and a cleanup plan.',
    h1: ['Read the whole site, not just the ', 'homepage', ''],
    lede: 'Deep Crawl discovers a site’s pages, groups them by template and samples each group. You get merged tokens, a component inventory, the places where pages disagree, and a markdown cleanup plan.',
    facts: [['50 to 200', 'pages per crawl'], ['3 per template', 'pages sampled'], ['40 minutes', 'at most per job']],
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
      ['What does it cost?', 'Nothing. Deep Crawl is free with a Google account, with a daily limit.'],
      ['Does it read every page?', 'No. It samples up to three pages per shared template, which is why 200 pages can describe a much larger site.'],
      ['Can I read pages behind a login?', 'Not in Deep Crawl. The agency tools can attach a credential to a project, and the CLI accepts cookies on your own machine.'],
      ['Where do the results go?', 'To a Vault snapshot of kind “deep” and a report page, with the cleanup plan as a markdown download.'],
    ],
    docs: 'cloud-deep-crawl',
    cta: { label: 'Start a Deep Crawl', href: '/projects/deep' },
  },

  'verified-clone': {
    slug: 'verified-clone',
    name: 'Verified Clone',
    tone: 'purple',
    status: 'live',
    title: 'Verified Clone: a UI kit that arrives with a fidelity score',
    summary: 'Generate a UI kit from a saved project, re-render it against the source, repair what is off and read the measured score.',
    h1: ['A clone that comes with a ', 'fidelity score', ''],
    lede: 'From a saved project, designlang generates component definitions, renders them next to the source page, pixel-compares each one and repairs the weak ones for up to three rounds. You get the kit and the number that was measured.',
    facts: [['0 to 100', 'fidelity per component'], ['3 rounds', 'of repair at most'], ['Free', 'with a Google account']],
    how: [
      ['Start from a project', 'Pick a project with a snapshot. The source page is read again, and the measured tokens and component styles are the only input.'],
      ['Generate', 'A model writes component definitions inside a fixed vocabulary of CSS properties. Anything outside it is dropped.'],
      ['Render and compare', 'Each component is rendered in a local browser and pixel-diffed against the source, and the score is measured, not estimated.'],
      ['Repair and download', 'Components under 90 are repaired for up to three rounds, and a repair only counts if it beats the best so far. Download the kit as a Tailwind and React repository.'],
    ],
    uses: [
      ['Prototypes', 'Know how close a starting point really is before building on it.'],
      ['Migrations', 'Check a rebuilt page against the old one.'],
      ['Handoff', 'Attach a number to “matches the site”.'],
    ],
    caveats: 'The kit covers components the page shows, not whole pages. Independent benchmarks say clone tools are not pixel-accurate, so the score is the measured number and a component with nothing to compare against is shown without one.',
    faq: [
      ['What do I get?', 'A kit of components with a measured fidelity score each, a gallery to preview them, and a download with the code. The free CLI has designlang verify and designlang fidelity for scoring a clone you made yourself.'],
      ['What happens if it fails?', 'You get no kit and the reason: the source could not be read, the model call failed, the time ran out or the result could not be saved.'],
      ['What does it need?', 'A project with a snapshot and a Google account. It is free, with a daily limit.'],
      ['How many can run at once?', 'One kit at a time per account, and six an hour.'],
    ],
    docs: 'cli-reference',
    cta: { label: 'Build a kit from a project', href: '/projects' },
  },

  'competitor-watch': {
    slug: 'competitor-watch',
    name: 'Competitor Watch',
    tone: 'grey',
    status: 'live',
    title: 'Competitor Watch: know the moment a competitor changes',
    summary: 'Market Intel watches your competitors: pricing, positioning, launches, design and stack, checked daily, with a Monday brief.',
    h1: ['Know the moment a ', 'competitor', ' changes'],
    lede: 'Add competitors by address. designlang finds their key pages (home, pricing, product, changelog, blog, careers, docs and signup), checks them every day, and tells you what really changed: a price, a plan, a headline, a launch, a rebrand. High-severity moves arrive within hours; everything else is in a brief every Monday, by email and Slack.',
    facts: [['8', 'key pages per competitor'], ['Daily', 'checks, Monday brief'], ['2 re-checks', 'before a change counts']],
    how: [
      ['Add competitors', 'Paste their addresses. designlang reads the sitemap and the nav to find up to 8 key pages each. Add your own site too.'],
      ['Daily checks', 'Each page is captured in a fresh browser. Pricing tables are parsed into plans and prices, headlines and calls to action are read, the sitemap is compared, and the home page gets a full design and stack read.'],
      ['Only real changes', 'A change counts only after two more checks see it, so A/B tests, rotating testimonials, dates, cookie banners and ads never reach you.'],
      ['The Monday brief', 'The top changes of the week ranked by importance, with before and after crops and a short why-it-matters, plus a section per competitor and a market trend line. A brief can carry your own brand.'],
    ],
    uses: [
      ['Pricing', 'Learn the day a rival raises a price or adds a plan.'],
      ['Positioning', 'See headline and value-proposition rewrites across your market.'],
      ['Client reporting', 'Send a white-label weekly brief to a client.'],
    ],
    caveats: 'Market Intel reads public pages the way any visitor sees them. It reports what it measured (prices, copy, pages, colours, type, stack), not traffic or revenue. The written summaries only state values from the measured change; anything else is removed before the brief is sent. The side-by-side comparison view at /compete still holds your site and up to four others per group.',
    faq: [
      ['What does it cost?', 'Nothing. Competitor watching is free with a Google account, with a daily limit.'],
      ['What does it measure?', 'Prices, copy, pages, colours, type and stack on public pages, the way any visitor sees them. It does not report traffic or revenue.'],
      ['How fast are alerts?', 'Checks run daily. A big change (a price, a plan, a rebrand, a launch) is confirmed on two re-checks within a few hours and sent at once; the rest waits for Monday.'],
      ['Can my team see it?', 'Yes. Watchlists belong to a workspace, and members see them according to their role.'],
    ],
    docs: 'cloud-competitor-watch',
    cta: { label: 'Start watching', href: '/intel' },
  },

  agency: {
    slug: 'agency',
    name: 'Agency',
    tone: 'white',
    status: 'live',
    title: 'designlang for agencies: white-label reports, bulk runs and an API',
    summary: 'Client-ready brand reports under your own name, bulk extraction, authenticated crawling and an HTTP API.',
    h1: ['Deliver the audit under ', 'your name', ''],
    lede: 'These tools are built for people who read other people’s sites for a living. Put your name on the brand report, run a client’s whole list at once, read staging sites behind a login, and call it all from your own tools.',
    facts: [['100', 'URLs per bulk run'], ['1', 'credential per project'], ['Free', 'with a Google account']],
    how: [
      ['Brand your reports', 'White-label reports carry your name. Send the link, or protect it with a password the client types.'],
      ['Run a list', 'Paste or upload up to 100 URLs. The bulk job extracts each one and returns a CSV of results.'],
      ['Read behind a login', 'Attach one credential to a project: basic auth, a cookie string or a request header. It is stored encrypted and only sent to that project’s host.'],
      ['Call the API', 'Make a key and POST to /api/v1/extract. Each key has a rate limit.'],
    ],
    uses: [
      ['Pitches', 'Open with a branded read of the prospect’s own site.'],
      ['Portfolio audits', 'Run every client’s homepage monthly and keep the CSV.'],
      ['Internal tools', 'Pull tokens into a design ops dashboard through the API.'],
    ],
    caveats: 'White-label reports, bulk extraction, authenticated crawling and the API are free with a Google account, with a daily limit. Only read sites you have permission to read.',
    faq: [
      ['What does it cost?', 'Nothing. The agency tools are free with a Google account, with a daily limit.'],
      ['Can my team use it together?', 'Yes. A workspace is shared by everyone in it, and an invite stays open until it is accepted or revoked.'],
      ['Is the API stable?', 'It is versioned under /api/v1 and described by an OpenAPI file. The API reference lists the endpoints and error codes.'],
      ['Do clients need an account?', 'No. Clients open the report link, and enter the password if you set one.'],
    ],
    docs: 'cloud-agency',
    cta: { label: 'Open the agency tools', href: '/agency' },
  },
};

export function featureList() {
  return FEATURE_ORDER.map((slug) => FEATURES[slug]);
}

export function getFeature(slug) {
  return FEATURES[slug] || null;
}
