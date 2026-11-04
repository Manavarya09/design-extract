import { SITE_URL } from '../seo-config';
import { docsByGroup, EXTERNAL_DOCS } from '../../lib/marketing/docs.js';
import { GUIDES } from '../../lib/marketing/guides.js';
import { breadcrumbLd } from '../../lib/marketing/schema.js';
import cliReference from '../../lib/docs/cli-reference.json';
import DocsShell from '../components/marketing/DocsShell';
import JsonLd from '../components/marketing/JsonLd';
import CopyCmd from '../components/CopyCmd';
import CommandIndex from './CommandIndex';
import './docs-home.css';

export const metadata = {
  title: 'Docs — designlang',
  description: "Help center for designlang: getting started, every CLI command, MCP setup for Claude Code and Cursor, the GitHub Action and the Figma plugin.",
  alternates: { canonical: `${SITE_URL}/docs` },
  openGraph: { title: 'designlang docs', description: 'Guides for the free designlang CLI.', url: `${SITE_URL}/docs` },
};

// What one read of a site writes, from a real run (public/gallery/stripe-com).
const WRITES = [
  ['design-tokens.json', 'W3C DTCG tokens'],
  ['tailwind.config.js', 'Tailwind v3, and v4 @theme'],
  ['variables.css', 'CSS variables'],
  ['figma-variables.json', 'Figma variables'],
  ['shadcn-theme.css', 'shadcn/ui theme'],
  ['DESIGN.md', 'the brand, for AI editors'],
  ['motion-tokens.json', 'durations and easing'],
  ['preview.html', 'a visual report'],
];

const STEPS = [
  { title: 'Read a site', cmd: 'npx designlang stripe.com', note: 'Opens the page in a real browser and writes its design system as files.' },
  { title: 'Score a page', cmd: 'npx designlang slop yoursite.com', note: 'How generic it looks, out of 100. Add --brand DESIGN.md to see how close it is to your brand.' },
  { title: 'Connect your editor', cmd: 'npx designlang mcp', note: 'Claude Code, Cursor and Windsurf read your tokens and check their own screens.' },
];

export default function DocsHome() {
  const groups = docsByGroup();
  const commands = [...cliReference.commands].sort((a, b) => a.name.localeCompare(b.name));
  return (
    <DocsShell current="">
      <JsonLd data={{ '@context': 'https://schema.org', '@graph': [breadcrumbLd([['designlang', '/'], ['Docs', '/docs']])] }} />

      <header className="dh-hero">
        <h1>Docs</h1>
        <p>The designlang CLI is free and open source, version {cliReference.version}. Three commands cover most of what people do with it; everything else is below.</p>
      </header>

      <ol className="dh-steps" aria-label="Quickstart">
        {STEPS.map((s, i) => (
          <li key={s.title} className="dh-step">
            <span className="dh-step-n" aria-hidden>{i + 1}</span>
            <div className="dh-step-body">
              <h2>{s.title}</h2>
              <p>{s.note}</p>
              <CopyCmd cmd={s.cmd} />
              {i === 0 ? (
                <ul className="dh-writes" aria-label="Files it writes">
                  {WRITES.map(([f, what], k) => <li key={f} style={{ animationDelay: `${k * 45}ms` }}><code>{f}</code><span>{what}</span></li>)}
                  <li className="dh-writes-more"><span>and {cliReference.commands.length - 1} more commands for everything else</span></li>
                </ul>
              ) : null}
            </div>
          </li>
        ))}
      </ol>

      <section className="dh-sec" aria-labelledby="dh-topics">
        <h2 id="dh-topics" className="dh-h">Topics</h2>
        <div className="dh-topics">
          {groups.map((g) => (
            <div key={g.group} className="dh-topic-group">
              <h3>{g.group}</h3>
              <ul>
                {g.docs.map((d) => (
                  <li key={d.slug}><a href={`/docs/${d.slug}`}><b>{d.title}</b><span>{d.summary}</span></a></li>
                ))}
                {EXTERNAL_DOCS.filter((e) => e.group === g.group).map((e) => (
                  <li key={e.href}><a href={e.href}><b>{e.title}</b><span>{e.summary}</span></a></li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="dh-sec" aria-labelledby="dh-cmds">
        <h2 id="dh-cmds" className="dh-h">Every command</h2>
        <CommandIndex commands={commands.map(({ name, description, options }) => ({ name, description, options: options?.map((o) => o.long) }))} />
      </section>

      <section className="dh-sec" aria-labelledby="dh-guides">
        <h2 id="dh-guides" className="dh-h">Guides</h2>
        <ul className="dh-guides">
          {GUIDES.map((g) => (
            <li key={g.slug}><a href={`/guides/${g.slug}`}><b>{g.title}</b><span>{g.summary || g.description}</span></a></li>
          ))}
        </ul>
      </section>

      <section className="dh-help" aria-labelledby="dh-help">
        <h2 id="dh-help">Still stuck?</h2>
        <p>Open an issue with the command you ran and what it printed, or write to <a href="mailto:manav@designlang.app">manav@designlang.app</a>.</p>
        <a className="btn" href="https://github.com/Manavarya09/design-extract/issues" target="_blank" rel="noreferrer">Open an issue on GitHub</a>
      </section>
    </DocsShell>
  );
}
