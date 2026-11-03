// The designlang Cloud launch entry, shown above the CLI release notes.
// Cloud ships from the website, so it has no npm version of its own.

const SHIPPED = [
  ['Vault and diff', 'Save snapshots into projects, compare any two, and share the result.', '/docs/cloud-vault'],
  ['Monitoring', 'Daily, 3-day or weekly checks that alert only after a confirm re-run agrees.', '/features/monitoring'],
  ['Public changelog', 'Publish a project’s confirmed changes as a page with an RSS feed.', '/docs/cloud-monitoring'],
  ['Brand Context and Brand Check', 'A hosted MCP server for a saved project, and code linting against it.', '/features/brand-context'],
  ['Dashboard, search and share links', 'Run history, a token explorer and links you can send.', '/dashboard'],
  ['Workspaces', 'Team and Agency plans with roles, shared credits and comments.', '/docs/cloud-teams'],
  ['AI Design Assistant', 'Ask questions of a saved project from the assistant page.', '/assistant'],
  ['Integrations', 'Slack alerts, the GitHub Preview Gate and the Figma plugin.', '/integrations'],
  ['Agency tools and the API', 'White-label reports, bulk runs, authenticated reads and /api/v1.', '/features/agency'],
  ['Chrome extension', 'Preview from the toolbar and save to a project.', '/docs/chrome-extension'],
  ['Competitor Watch', 'Watch 5, 20 or 100 competitors daily, with instant alerts and a Monday brief.', '/features/competitor-watch'],
  ['Deep Crawl', 'Read 50 to 200 pages, sampled by template.', '/features/deep-crawl'],
  ['Responsive and interaction capture', 'Per-width tokens, and hover, focus and scroll motion recorded safely.', '/docs/cli-reference'],
  ['Time Machine', 'A site’s history from the Internet Archive.', '/features/time-machine'],
  ['Design Debt Score', 'A 0 to 100 score for how much styling resolves to a token, with a ranked plan, a trend and a cleanup pull request.', '/features/design-debt'],
  ['Verified Clone', 'A UI kit generated from a project, re-rendered against the source and scored.', '/features/verified-clone'],
  ['Token system rebuild', 'Rebuild a site’s tokens as layers with dark-mode generation, edit them and export.', '/projects'],
  ['Edge states and provenance', 'Capture 404, validation, loading, empty and disabled states, and trace each value to the rule that wins.', '/projects'],
  ['Robustness matrix', 'Colour vision simulation, WCAG 2.2 checks and a 320px reflow test with a score.', '/projects'],
  ['Stack X-ray', 'The frameworks, libraries and hosting a site uses. Pro adds versions and the evidence behind them.', '/projects'],
  ['Font intelligence', 'Identify the fonts on a page, with licence notes, alternatives and size-adjust CSS.', '/fonts'],
  ['Asset pack and logo kit', 'Icons and logos collected from a page, with a logo kit sheet and downloads.', '/projects'],
  ['AI brand guidelines', 'A brand guidelines document built from a project, with every claim cited, edit mode, exports and share links.', '/projects'],
  ['Hosted docs sites', 'Publish a project’s design system as a docs site with versions, a password and a static ZIP.', '/projects'],
];

export default function CloudLaunch() {
  return (
    <section className="cl-cloud" id="cloud-launch" aria-labelledby="cloud-launch-h">
      <p className="cl-cloud-date">November 2026</p>
      <h2 id="cloud-launch-h" className="cl-cloud-title">designlang <strong>Cloud</strong> launches</h2>
      <p className="cl-cloud-lede">
        The free CLI stays free and MIT licensed. Cloud adds a hosted layer for people who need history,
        alerts and teams: Pro at $9 a month with 200 credits, Team at $29, Agency at $79.
        The <a href="/pricing">pricing page</a> has the details.
      </p>
      <h3>What is in it</h3>
      <ul className="cl-cloud-list">
        {SHIPPED.map(([name, body, href]) => (
          <li key={name}><a href={href}><strong>{name}</strong></a>. {body}</li>
        ))}
      </ul>
      <h3>Also in this release</h3>
      <ul className="cl-cloud-list">
        <li>One credit system for every hosted run, replacing the old daily cap. Failed runs return their credit.</li>
        <li>A stricter address guard on every hosted read: DNS results, redirects and sub-requests are checked, not just the first URL.</li>
        <li>On a benchmark of 8 sites, the engine found the right primary colour on 7 against 4 for Dembrandt 0.39.2, with a 10.3 s median against 29.4 s. See the <a href="/compare/dembrandt">comparison</a> for the method and its limits.</li>
      </ul>
    </section>
  );
}
