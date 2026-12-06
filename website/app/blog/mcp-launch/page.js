import Art from '../../components/Art';
import { pageMeta } from '../../../lib/seo/meta.js';
import JsonLd from '../../components/marketing/JsonLd';
import { articleLd } from '../../../lib/marketing/schema.js';

const TITLE = 'designlang MCP launch: design tokens in Claude Code and Cursor';
const DESCRIPTION = "designlang ships an MCP server, so Claude Code, Cursor and Windsurf can read any website's design tokens as native tools. Setup and examples.";
const PUBLISHED = '2026-05-15';
export const metadata = pageMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: '/blog/mcp-launch',
  ownImage: true,
  type: 'article',
});

export default function McpLaunchPost() {
  return (
    <main>
      <JsonLd data={articleLd({ path: '/blog/mcp-launch', headline: TITLE, description: DESCRIPTION, published: PUBLISHED })} />
      <article className="pg-hero" style={{ paddingBottom: 96 }}>
        <div className="wrap-narrow">
          <Art name="blog" className="is-hero" sizes="(max-width: 900px) 100vw, 760px" priority />
          <span className="count-pill">Post &middot; <time dateTime={PUBLISHED}>{PUBLISHED}</time></span>
          <h1 className="h1" style={{ fontSize: 'clamp(36px, 5vw, 60px)', marginTop: 18, maxWidth: '12.96em' }}>
            Extract once, <strong>ground</strong> every prompt.
          </h1>
          <p className="lede" style={{ marginTop: 18 }}>
            How to wire designlang into Claude Code, Cursor and Windsurf with one command —
            so your AI editor stops hallucinating colours, fonts and component shapes.
          </p>

          <div className="prose" style={{ marginTop: 40 }}>
            <h2>The problem</h2>
            <p>
              You ask Claude Code to &ldquo;build a pricing page in our brand.&rdquo; Claude doesn&rsquo;t know
              your brand. It guesses. The result looks like AI. You spend the next hour pasting hex
              codes and font names into the prompt.
            </p>

            <h2>The fix</h2>
            <p>
              Run <code>designlang mcp</code> once. designlang exposes your design system &mdash;
              every extracted token, every component anatomy, every WCAG remediation suggestion &mdash;
              as a Model Context Protocol resource. Claude Code reads it like a native tool. Cursor
              reads it. Windsurf reads it. The same payload, three editors.
            </p>

            <h2>Wire it up — Claude Code</h2>
            <pre>{`# .claude/mcp.json
{
  "mcpServers": {
    "designlang": {
      "command": "npx",
      "args": ["designlang", "mcp", "--url", "https://yourbrand.com"]
    }
  }
}`}</pre>

            <h2>Wire it up — Cursor</h2>
            <pre>{`# ~/.cursor/mcp.json
{
  "mcpServers": {
    "designlang": {
      "command": "npx",
      "args": ["designlang", "mcp", "--url", "https://yourbrand.com"]
    }
  }
}`}</pre>

            <h2>Wire it up — Windsurf</h2>
            <pre>{`# ~/.codeium/windsurf/mcp_config.json
{
  "mcpServers": {
    "designlang": {
      "command": "npx",
      "args": ["designlang", "mcp", "--url", "https://yourbrand.com"]
    }
  }
}`}</pre>

            <h2>What the editor sees</h2>
            <p>
              The MCP server exposes 5 resources and 4 tools:
            </p>
            <ul>
              <li><code>tokens://current</code> — the full DTCG token tree</li>
              <li><code>regions://current</code> — semantic regions detected on the live page</li>
              <li><code>components://current</code> — clustered components and their slots</li>
              <li><code>a11y://current</code> — WCAG findings + remediation suggestions</li>
              <li><code>css-health://current</code> — specificity graph, dead rules, dup count</li>
            </ul>
            <p>
              Plus tools to re-extract from a new URL, refresh the cache, query a single token by
              path and write the agent rule files (<code>AGENTS.md</code>, <code>.cursorrules</code>, Claude skills) into
              the active workspace.
            </p>

            <h2>Why this beats &ldquo;just paste tokens into the prompt&rdquo;</h2>
            <ul>
              <li>The token set updates the moment you re-extract; the prompt does not.</li>
              <li>Components, anatomy and accessibility findings are too large to fit in a system prompt.</li>
              <li>Claude Code can <em>call</em> the resource on demand instead of carrying it in every turn.</li>
            </ul>

            <h2>Try it</h2>
            <pre>{`# 1. Wire MCP into your editor (snippet above)
# 2. Restart the editor
# 3. Ask: "extract designlang.app and summarise the palette"
# 4. Watch the editor fetch from the MCP resource — no copy-paste`}</pre>

            <p>
              Full source: <a href="https://github.com/Manavarya09/design-extract/blob/main/src/mcp">src/mcp</a>.
              CLI flags: <a href="/features#mcp">features page</a>. Questions: <a href="https://github.com/Manavarya09/design-extract/issues">GitHub issues</a>.
            </p>
          </div>
        </div>
      </article>
    </main>
  );
}
