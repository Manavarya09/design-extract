# designlang Cloud: novel paid features

Date: 2026-11-03. Status: proposal for the owner's decision. No product code is in this change. It extends `docs/plans/2026-11-03-designlang-cloud.md` (Release 1: Vault, diff engine, monitors, credits, SSRF guard) and assumes that plan's decisions: Pro at $9/mo or $90/yr, 200 credits/month, 10 projects, 10 monitors, Free = 3 lifetime live runs, 1 credit = 1 page extraction, monitor confirm re-runs free, the CLI and diff engine stay MIT.

---

## 0. Summary

The research points one way. People are not short of extractors. Dembrandt is MIT, has an MCP server, a drift gate and a hosted beta. They are short of **enforcement**: AI agents and developers hardcode hex values even when a token system exists, and nothing closes the loop from "the brand" to "the code that was just written".

So the headline is not "monitoring". It is the loop:

**live site -> Vault -> served to the AI agent over MCP -> every line the agent writes is checked against it -> alerts when production drifts.**

Release 1 already builds the Vault, the diff and the alarm. Two additions turn that into the loop (a hosted Brand Context server and a Brand Check), and a third (a public Design Changelog) gives the product a growth surface. All three reuse the Release 1 streams and cost almost no VM compute.

| | Feature | Effort | Release |
|---|---|---|---|
| 1 | Brand Context Server (hosted MCP for a saved project) | M | **R1** |
| 2 | Brand Check (lint code or a URL against a saved system, with autofix) | M | **R1** |
| 3 | Public Design Changelog (auto-published from monitors, RSS) | S | **R1** |
| 4 | Preview Gate (PR bot: token, visual and a11y diff on preview deploys) | M | R2 |
| 5 | Source-of-Truth Drift (your tokens/Figma export vs what is live) | M | R2 |
| 6 | Audit Pack (multi-page crawl, cleanup plan, client share link) | M | R2 |
| 7 | Competitor Watch digest and trend charts | M | R3 |
| 8 | A11y regression lane | S | ride-along (schema now) |
| 9 | Motion and voice drift lanes | S | ride-along (schema now) |
| 10 | Chrome extension "Save to Vault" | L | R3 |
| 11 | Rebrand codemod (theme-swap a codebase) | L | R3, CLI first |
| 12 | Health timeline | S | ride-along |

---

## 1. Research

Method: web search and page fetches on 2026-11-03. **Limits, stated plainly:** the search tool did not surface any Hacker News or X thread on this topic, and Reddit was reachable only through archive mirrors. Evidence below is therefore Reddit (via mirror), dev.to, vendor docs and pricing pages. Vendor blogs are marketing, and where sources conflict I say so. Nothing here is a measured survey.

### 1.1 What people struggle with

**A. AI agents ignore the design system, and prose rules do not fix it.**
- r/FigmaDesign, "Spent a month solving the problem because our AI agent kept ignoring design tokens" (Dec 2025). A 24-person team with clean Figma tokens still had developers hardcoding hex values. Their first audit showed **34% token coverage** against an assumed 80%+. Top replies: lint for token use, rather than rely on the agent (u/C0git0); generate a CSS variables file "so it physically cannot invent new hex values" (u/Far-Plenty6731); "Design.md file is your answer" (u/DanFlashes19). The thread is small (2 points, 20 comments), so it shows the pain, not its size. [mirror](https://reddit.sentinel-team.org/posts/1thepzu/snapshots/2026-05-20T09%3A21%3A08.386377Z)
- dev.to, "My AI agent guesses design tokens repeatedly, MCP doesn't fix it either". The author connected Figma over MCP and still got hardcoded hex values. Quote: "MCP gave agent access to the file. Not understanding of the design." What worked was a per-component spec listing the token for each element, plus a Tailwind v4 `@theme` block so the token name appears before the hex. [dev.to](https://dev.to/karthikeyan_sridhar_ecc11/my-ai-agent-guesses-design-tokens-repeatedly-mcp-doesnt-fix-it-either-570m)
- Builder.io, "How to make AI agents follow your design system". Its summary line: "prose always loses to code". Agents copy the nearest example in the repo, game checks with suppression comments, and pick colours by visual resemblance (a raw `red.500`) instead of the semantic layer. Fixes: lint rules with error messages that tell the agent where to go, a Stylelint rule that forces semantic tokens, one verification command before a PR. Vendor blog, anecdotal. [Builder.io](https://www.builder.io/blog/how-to-make-ai-agents-follow-your-design-system)
- Cursor's own guidance for designers recommends a hand-written `.cursor/rules/design-system.mdc`; guides recommend an always-apply "no raw hex" rule. These are manual and go stale. [Cursor](https://cursor.com/for/designers), [AI Brand Kits](https://www.aibrandkits.com/blog/best-cursor-rules-brand-consistency-2026)
- Google open-sourced DESIGN.md (the Stitch format) as the agent-readable design file, and it can be extracted from a URL. Sources disagree on whether it is a formal spec. This is a format, not a service: nothing keeps it current or checks code against it. [The Decoder](https://the-decoder.com/googles-open-source-design-md-gives-ai-agents-a-prompt-ready-blueprint-for-brand-consistent-design/), [DEV](https://dev.to/stevengonsalvez/google-stitch-ai-native-ui-design-that-actually-understands-your-design-system-58f2)

**B. Design-system MCP access is priced for enterprises.**
- Figma's MCP server limits Starter and view/collab seats to **6 tool calls a month**; Dev and Full seats get per-minute and daily limits (figures differ between sources). The desktop server needs a paid Dev or Full seat. [Figma docs](https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/), [Replit docs](https://docs.replit.com/replitai/mcp/figma)
- zeroheight: Free and Starter get "Standard Search", **500 MCP calls/month**; Starter is $49 per editor per month. [zeroheight pricing](https://www.zeroheight.com/pricing)
- Supernova: Pro is **$399/month** with 2 consumer MCP servers; Starter (free) has 1. [Supernova pricing](https://www.supernova.io/pricing)
- Tokens Studio: Team is €39/month billed annually for one editor; Organization €499/month. [Tokens Studio pricing](https://tokens.studio/pricing)
- Lovable now ships "Design Systems" on every paid plan, built from guidelines, screenshots or Figma files. The source says nothing about live-URL input or about propagating changes to existing projects. [Create With](https://www.createwith.com/tool/lovable/updates/lovable-design-systems-bring-brand-consistency-to-every-paid-plan)

Reading: every incumbent that serves a design system to an AI **starts from a design file a team curated**. None starts from "any live site, in 10 seconds", and none sits at $9.

**C. Production drifts from the design system, and nobody sees it.**
- The same r/FigmaDesign audit (34% coverage). Figr and Atomize both describe variables being opt-in per property, so unbound values pile up unnoticed, and spacing and radius drift is harder to spot than colour drift. [Figr](https://figr.design/blog/figma-design-system-drift), [Atomize](https://atomize.tools/blog/find-untokenized-values-figma/)
- Dembrandt answers part of this with `--tokens <file>`, `--max-off-token <n>` and `--annotations github|azure` in the CLI and a drift Action. It is a CI gate, not a continuous watch with a trend. [Dembrandt README](https://github.com/dembrandt/dembrandt)

**D. Visual regression tools are priced and shaped for component teams.**
- Percy and Chromatic charge per snapshot; sources conflict on the numbers (Percy from $149 to $599/month depending on the source, and the comparison that says $599 is written by a rival). Chromatic is Storybook-first. Free tiers are 5,000 snapshots on both. The common complaint is cost growing with stories x viewports x CI runs. [Argos comparison (rival, biased)](https://argos-ci.com/blog/visual-testing-pricing), [Chromatic vs Percy (vendor)](https://Chromatic.com/compare/percy)
- Neither knows what a design **token** is. They report changed pixels, not "primary moved 4 dE".

**E. Watching a site's design is done with generic page monitors.**
- Visualping, ChangeTower, Panoramata and Rival IQ cover competitor change monitoring by screenshot and text diff. None report in design terms. [Visualping](https://visualping.io/blog/carefully-monitor-competitors), [Panoramata](https://www.panoramata.co/help-faq/competitor-change-website)
- Brandy and Logify keep a changelog **inside** a brand-guidelines tool or Figma. A search for a tool that auto-publishes a public design changelog from a live site found none. [Brandy](https://brandyhq.com/feature/brand-evolutions-and-changelog/), [Logify](https://www.producthunt.com/products/logify-3)
- Project Wallace tracks CSS metrics over time (free, no public price; token comparison between commits is described as planned). [Project Wallace](https://projectwallace.com/)

**F. Accessibility has a legal clock.**
- The EU Accessibility Act became enforceable on 28 June 2025. French advocacy groups sent notices to four grocery retailers within days (one vendor blog says injunctions followed in Nov 2025; I could not verify that against a court source). Vendors report many firms published an accessibility statement and then stopped checking. EN 301 549 points at WCAG 2.1 AA. Mostly vendor blogs, so low confidence on the specifics. [Level Access](https://www.levelaccess.com/blog/eaa-compliance-in-2026-how-enforcement-has-evolved-and-what-to-expect-next/), [PageCrawl](https://pagecrawl.io/blog/european-accessibility-act-compliance-monitoring-wcag.md)

**G. Agencies audit other people's sites by hand.**
- Brand-audit guides are checklists: sample colours with a picker, count typefaces, look for undefined secondary colours. Dembrandt sells a fixed-price, two-working-day "design system audit" as a service (its price was not visible to me), which suggests the manual version has paying demand. I found no evidence beyond that, so "agencies feel this pain" is inferred. [Design Shack](https://designshack.net/articles/ux-design/visual-design-audit-guide/), [Dembrandt Explorer](https://www.dembrandt.com/explorer/cursor)

### 1.2 Competitor position, checked today

| Product | What it has | What it lacks (as far as I can verify) |
|---|---|---|
| **Dembrandt** (MIT, v0.39.x) | Extraction, DTCG/DESIGN.md/Tailwind v4/shadcn, `--compare` drift gate, `--tokens` off-token report, GitHub Action, **local stdio MCP** (`npx dembrandt mcp`), hosted beta (snapshots, visual diffs, API key sync), 21-brand public Explorer | No public price. MCP is local only, so it serves a run the user made, not a saved, always-current project. No code checker. I could not see inside the app. |
| Supernova | Hosted MCP, Agent, exporters | $399/month Pro; curated from Figma/Storybook, not from a live site |
| zeroheight | Docs + MCP + AI assistant | $49/editor; 500 MCP calls a month on cheap plans |
| Tokens Studio | Token authoring and Git sync inside Figma | Not an extractor; €39 and up per editor |
| Brandfetch / Brand.dev (Context.dev) | Brand API, logos and colours; Brand.dev has a style-guide endpoint | An API for apps, not a monitor or an agent loop. Brandfetch Growth is about $129/month (sources conflict). |
| Chromatic / Percy | Component and page visual testing | Pixels, not tokens; Storybook-first (Chromatic); per-snapshot pricing |
| Project Wallace | CSS metrics over time | No hosted token diff or alerts yet |
| Figma Dev Mode MCP | Design file context for agents | Needs a paid seat; 6 calls/month on low tiers; reads the file, not production |
| v0 / Lovable / Bolt | Generate UI; Lovable has Design Systems | Brand input is manual (files, screenshots); no check that output stayed on brand |

---

## 2. Candidate features

Conventions: **Credits** follow Release 1 (1 credit = 1 page extraction; monitor confirm re-runs free; cached manual runs still cost 1). **Files** name existing modules to reuse and new ones to add. New code goes in `src/` (MIT) when it is pure logic and in `website/` when it needs accounts, storage or the VM.

### Scorecard

| # | Feature | Evidence of need | Novelty | Effort | Fit with R1 streams | Pick |
|---|---|---|---|---|---|---|
| 1 | Brand Context Server | High (A, B) | High | M | Needs D's bundle | R1 |
| 2 | Brand Check | High (A) | High | M | Needs B's colour code | R1 |
| 3 | Public Design Changelog | Medium (E) | High | S | Rides D + E | R1 |
| 4 | Preview Gate | Medium-high (C, D) | Medium | M | Needs API keys + vault upload | R2 |
| 5 | Source-of-Truth Drift | High (A, C) | Medium | M | Needs monitors | R2 |
| 6 | Audit Pack | Medium (G, inferred) | Medium | M | Needs multipage hosting | R2 |
| 7 | Competitor Watch digest | Medium (E) | Medium | M | Needs monitors + email digest | R3 |
| 8 | A11y regression lane | Medium (F) | Medium | S | Schema decision | with R1 schema |
| 9 | Motion/voice drift lanes | Low-medium | High | S | Schema decision | with R1 schema |
| 10 | Chrome extension | Medium | Low-medium | L | Independent | R3 |
| 11 | Rebrand codemod | Medium | Medium | L | Needs mapping engine | R3 |
| 12 | Health timeline | Low | Low | S | Free rider | with R1 UI |

---

### 1. Brand Context Server (hosted MCP for a saved project)

**Problem.** Agents guess tokens. MCP to a design *file* gave access, not understanding (dev.to). Rules files go stale (Builder.io). Today a designlang user runs `designlang extract --emit-agent-rules` once and pastes files; the MCP server in `src/mcp/server.js` is stdio-only and reads a local output directory. Nothing keeps an agent on the current brand.

**Idea.** Every Vault project gets a stable remote MCP endpoint. Claude Code, Cursor, Codex and any other client connect once with a project key. The server returns, on every call, the **latest or pinned snapshot's** tokens, DESIGN.md, resolved semantic roles ("primary action = #635bff, text on it = #fff"), the nearest-token lookup, failing contrast pairs, and the "do not invent" rules. Because it is bound to the Vault, a confirmed drift on production changes what the agent is told.

**Who pays.** Front-end devs and indie hackers using Claude Code or Cursor; agencies that start every client build with the client's live site as the brief; teams on v0/Lovable who paste the context in.

**How it works.**
- Reuse `buildTools` / `buildResources` from `src/mcp/tools.js` and `src/mcp/resources.js` (they are pure and already take `{ design, tokens }`). `search_tokens`, `find_nearest_color` and `list_failing_contrast_pairs` need only the tokens and palette. `get_region`/`get_component` need data a snapshot does not hold, so v1 omits them or serves a trimmed `components` block from the snapshot.
- New `src/mcp/hosted.js`: a thin adapter `buildHostedTools(snapshot, bundle)` that maps the snapshot to the shape those builders expect, adds `get_design_md`, `get_brand_rules`, `get_snapshot_info` (which snapshot, how old, is production drifting), and `check_code` (feature 2).
- Transport: a stateless JSON-RPC route `website/app/api/mcp/route.js` (Streamable HTTP, POST only; `initialize`, `tools/list`, `tools/call`, `resources/*`). `@modelcontextprotocol/sdk` is already a root dependency; verify whether its web-standard Streamable HTTP transport works in a Next route handler on the pinned version, and if not, hand-roll the three methods (the server is stateless, so this is a few dozen lines). Keep the `initialize` tolerance patch from the end of `src/mcp/server.js`.
- Auth: new migration `20261110000300_context.sql` (new **Stream F**): `context_keys(id, user_id, project_id, key_hash, label, created_at, last_used_at, revoked_at)`; key format `dlk_<32 random bytes base64url>`, shown once, stored as SHA-256. Client sends `Authorization: Bearer dlk_...` (never in the URL). Per-key rate limit 60/min in memory, plus a monthly call counter row.
- Data: reads `snapshots.data` (10 to 15 KB) and `/data/vault/<id>/bundle.json.gz`. **Ask of Stream D:** have the bundle include `design.md` and the four `formatAgentRules` files from `src/formatters/agent-rules.js`, generated at save time while the full `design` object is still in memory.
- Cache the parsed snapshot per project for 60 s. A call is one Postgres read plus an in-memory function, so there is no browser and no VM cost worth metering.
- **Security (do not skip).** The snapshot comes from an arbitrary third-party site, and its output goes into a user's coding agent. Any string a site controls (button text, font names, token labels, voice samples) is a prompt-injection vector. Emit only validated structure: hex by regex, numbers by type, font names by `^[\w \-]{1,60}$`. Voice samples, if included, are quoted, length-capped, and labelled as data. Never put site text into the rules prose. Add a test with a hostile fixture.
- Setup UX: the project page shows a one-line command per client (`claude mcp add --transport http ...`, a `.cursor/mcp.json` block, and a `.mcp.json` block) with the key already filled in.

**Effort.** M. About 2 to 3 days for one agent, once D's bundle exists. The adapter and tools are small; the key table, rate limit and hostile-fixture test are the real work.

**Credits.** Reads: **0**. They never touch a browser. A `check_url` tool (live render) costs 1 credit and is off unless the key is flagged `allow_live`. Refreshing the project is a normal monitor check or manual run at 1 credit.

**Free vs Pro.**
- Free: the existing free emitters (`.cursor/rules`, `agents.md`, `CLAUDE.md.fragment`, DESIGN.md, CSS variables) stay free in the CLI and on the extract page. Hosted: 1 project, 1 key, pinned to the snapshot you chose, **300 calls a month**.
- Pro: 10 projects, 5 keys per project, "follow production" (always the newest confirmed snapshot), **20,000 calls a month per project (fair use)**, usage graph per key, revoke and rotate.
- The 300-call free allowance is below zeroheight's 500 on purpose: enough to try a build session, not enough to depend on. Pro's 20,000 is the real comparison.

**Why competitors do not have it.** Supernova and zeroheight serve a curated system and charge for it ($399, $49 per editor). Figma's MCP reads a file and is rate-limited on low seats. Dembrandt's MCP is local and ephemeral. No one serves "whatever the live site is now" to an agent, versioned, at $9.

**UI concept.** Project page, a new bento tile row under the timeline. A wide **lime** card, "Connect your agent", with three tabs (Claude Code, Cursor, Other) over a navy code block holding the command and a purple "Copy" button; the key is masked with a reveal-once state. Beside it a **light-purple** tile, "Serving snapshot 14 · 3 days old · production in sync" with a lime pill. Below, a 7-day bar chart of calls per tool (`find_nearest_color`, `get_design_md`...), and a small table of keys with last-used time and a red "Revoke" text button. If production has drifted since the pinned snapshot, the status tile turns lime-outlined with "Production moved: primary changed. Update context?" and a purple button.

---

### 2. Brand Check (lint code or a live URL against a saved system)

**Problem.** "Lint for token use, rather than rely on an agent" (r/FigmaDesign). Builder.io's best result came from enforcement, not prose. Existing Stylelint token plugins need a token config someone wrote. `src/lint.js` audits a token file for sprawl, not source code. `src/drift.js` and Dembrandt's `--tokens` compare a **rendered page** to tokens, so they only catch a violation after it is built and deployed.

**Idea.** Paste code, point at a diff, or let the agent call a tool, and get back each off-brand value with the nearest on-brand token and an autofix patch. Three checks in one engine:
1. **Colour**: exact token value hardcoded (info: "use `var(--color-primary)`"), near miss (warn, with dE), off-palette (error).
2. **Scale**: font size, spacing, radius and shadow values off the extracted scales; font families not in the system; transition durations and easings off the motion tokens (designlang is the only extractor with motion tokens, so this check is unique).
3. **Contrast**: a foreground/background pair in the code that fails AA, with a passing token from `remediateFailingPairs`.

**Who pays.** Same devs as feature 1, plus teams that want a gate. The CLI half is free and MIT, so the paid part is the hosted project, the MCP tool and the CI annotation against a *live* source of truth.

**How it works.**
- New pure module `src/check/` (MIT): `scan.js` (finds colour, length, font-family, shadow and duration literals in CSS, SCSS, JSX/TSX style props and className, HTML, Vue, Svelte, including Tailwind arbitrary values like `bg-[#7c3aed]`; regex plus a tolerant tokenizer, no AST dependency in v1), `match.js` (nearest token), `fix.js` (emits replacements and a unified diff), `index.js`: `checkSource(text, { path, lang }, snapshot, { tolerance }) -> { violations[], fixes, summary }`.
- Colour distance: use OKLab from Stream B's `src/snapshot/color.js`. Do **not** reuse the RGB Euclidean metric in `src/drift.js` (the Cloud plan already calls it out).
- Token naming for suggestions: `src/formatters/_token-ref.js` plus `src/formatters/css-vars.js` and `src/formatters/tailwind-v4.js`, so the suggestion is a real `var(--...)` or Tailwind class for the project's stack (`src/extractors/stack-fingerprint.js` already detects the stack).
- Surfaces: (a) MCP tool `check_code` in feature 1, so the agent verifies its own output before finishing; (b) `POST /api/check` and a paste box on the project page; (c) CLI `designlang check <glob> --project <id> --annotations github` (pulls the tokens once with a project key and then runs **locally**, so source code never leaves the machine); (d) it reuses `src/ci.js` for the PR-comment markdown and exit codes.
- False-positive control (this decides whether people keep it on): ignore files and comments (`designlang-ignore-next-line`), an allowlist for one-off brand colours in illustrations, no flagging of `transparent`, `currentColor`, `inherit` or values inside `url()`/SVG data URIs, and a per-rule severity override. Ship with a fixture set of real open-source repos and publish the false-positive rate.
- Privacy: the hosted endpoint is a pure function, 100 KB request cap, nothing logged or stored.

**Effort.** M. About 3 days, mostly the scanner fixtures and the false-positive pass. The matching reuses Stream B's colour code.

**Credits.** Code checks: **0** (CPU for a few milliseconds). `check_url` (render a live or preview URL and report off-token computed values, the same thing `checkDrift` does today): **1 credit**.

**Free vs Pro.** CLI `designlang check` against a local token file: free, unlimited, MIT. Hosted: Free gets 20 checks a day against its one project from the paste box; Pro gets unlimited code checks across 10 projects, the MCP tool, "follow production" tokens, and the CI annotations against the Vault.

**Why competitors do not have it.** Stylelint token plugins and Mozilla's `use-design-tokens` need hand-written config and cover colour only. Dembrandt's `--tokens` checks *rendered* output. Tokens Studio and Supernova check design files, not code. A checker whose reference is "the live site's extracted system, in OKLab, with motion tokens, closed in the agent's own loop" does not exist that I could find.

**UI concept.** A split bento. Left, a navy code panel with line numbers; offending literals are underlined in a lime squiggle and each has a tiny purple chip (`#7b3fe3 -> var(--color-primary)  dE 1.8`). Right, a white card listing violations grouped by severity with counts in rounded pills (3 errors red-ink, 7 warnings lime, 12 info purple-tint) and a purple "Apply 14 fixes" button that downloads a patch. Header strip: "Checked against: Stripe · snapshot 14" with a switcher. A score ring at the top left ("92% on-brand").

---

### 3. Public Design Changelog

**Problem.** No tool auto-publishes a public history of a live site's design. Brandy and Logify keep one inside their own product. Teams that redesign in public (and competitors who want to watch) have only screenshots and Wayback.

**Idea.** One toggle on a project publishes `designlang.app/log/<slug>`: a reverse-chronological feed of *confirmed* changes, each with a plain-English headline ("Primary moved from #5469d4 to #635bff", "Heading font changed from Sohne to Inter"), a before/after swatch strip, and the screenshot pair. RSS/Atom and an embeddable badge ("Last design change: 9 days ago"). It is generated from the monitor's confirmed changes, so false alerts never reach the page.

**Who pays.** Agencies that want a living client changelog; open-source design systems; founders who want to show a brand evolving; and competitor watchers (the page is also how we show the product off in public).

**How it works.**
- Data source is Release 1: `monitor_checks.outcome = 'changed'`, `alerts.summary` (top changes), `snapshots`, and `diffSnapshots` output. No new extraction.
- New `src/snapshot/narrate.js` (MIT, template-based, **no LLM**, so no cost and no hallucination): turns a diff's `changes[]` into sentences by role and category ("Primary moved 4.1 dE", "Added card shadow", "Heading size scale gained 1 step"). Reuses `diffSnapshots`' severity.
- New migration (Stream F/G file): `public_logs(project_id, slug unique, enabled, listed boolean default false, show_screenshots, verified_domain boolean)`.
- Pages: `website/app/log/[slug]/page.js` (server-rendered, cached, with `opengraph-image.js` in the existing style), `website/app/log/[slug]/feed.xml/route.js`.
- Safety: third-party sites are a sensitivity. Default is **unlisted and `noindex`**. A log is only indexable and listed if the owner verifies the domain (a `<meta name="designlang-verify">` tag or a DNS TXT record). Unverified logs carry an "Unofficial, observed by designlang" label. Honour the `/bot` opt-out: a domain that opts out cannot be published.
- The Release 1 plan already proposes pointing `website/app/drift/page.js` at real monitors. This is the same plumbing with a nicer face.

**Effort.** S. About 1.5 days. The page and feed are templated, and the narration is pure.

**Credits.** **0.** It reads existing monitor output.

**Free vs Pro.** Free: publish a log from manual snapshots (up to 5, no monitors), with the "made with designlang" footer. Pro: auto-updating log from monitors, RSS, email subscribe, badge, 10 logs, hide screenshots, custom footer line.

**Why competitors do not have it.** Nothing in the search found an automatic, public, design-token-aware changelog from a live URL. It is the only feature on this list that markets itself: every public log is an indexable page and a backlink.

**UI concept.** A public page on the site's light background: a header card in light purple with the site name and a lime "Verified owner" pill, a "Last change 9 days ago" counter, and RSS/Subscribe buttons. Below, a vertical timeline. Each entry is a white bento card with a date chip, a one-line headline, a row of before/after colour swatches joined by an arrow, and a collapsible "Details" with the screenshot pair. A small lime sparkline at the top shows drift score by month.

---

### 4. Preview Gate (PR bot for preview deploys)

**Problem.** Reviewers cannot see a token-level change in a diff, only in a deploy. Visual-testing tools report pixels at per-snapshot prices (D). Dembrandt's Action annotates PRs on token drift but, from its README, has no visual diff in the PR and no noise filter.

**Idea.** A GitHub Action (`designlang/gate`) that waits for a preview URL (Vercel, Netlify, Cloudflare Pages `deployment_status`, or a URL you pass), captures it, diffs it against the **pinned production snapshot** in the Vault, and posts one sticky PR comment: drift score, token changes grouped by role, a changed-region screenshot, new a11y failures, and a pass/fail check. Approve to move the baseline when the PR merges.

**Who pays.** Teams with design-system or marketing-site repos; agencies that ship client sites.

**How it works.**
- Reuse `github-action/action.yml` and `diff-tokens.cjs` (stays as the free local path), `src/ci.js` for the markdown block and exit codes, Stream B's `diffSnapshots`/`diffScreenshots`, and Stream D's compare route.
- Needs two Release 2 items the Cloud plan already lists: **API keys** and a **Vault upload endpoint**. The Action calls `POST /api/gate` with the PR's preview URL, project and key; the server extracts (SSRF guard applies; previews are public `*.vercel.app` etc.), diffs, stores the PR snapshot unpinned with a short retention, and returns Markdown plus an image URL.
- Protected previews: pass the platform's bypass header via the existing header options in the crawler; document it.
- Concurrency and cost: one capture per push, debounced; skip the run if no CSS or asset file changed (the Action checks the diff).

**Effort.** M. About 3 to 4 days after API keys exist.

**Credits.** **1 per gate run** (the confirm re-run is free). A team with 40 pushes a month uses 40 credits, so the doc recommends the changed-files filter.

**Free vs Pro.** Pro only (CI runs spend credits). The local CLI drift gate stays free.

**Why it is better.** Same hosted idea as Dembrandt's beta but with the noise filter, a baseline you pin once, screenshot regions, a11y and the on-brand check in the same comment. It is parity-plus, not new ground, which is why it is Release 2, not 1.

**UI concept.** The PR comment itself: a header line "designlang gate: minor drift 6.2" with a lime or red badge, a three-column mini table (Colour, Type, Shape) with counts, the 12x8 changed-region image, and a collapsed list of token changes. In the app, a "Gates" tab lists recent PRs as rows with a coloured dot, score and a purple "Set as baseline" button.

---

### 5. Source-of-Truth Drift (your tokens versus what is live)

**Problem.** Tokens exist, production ignores them (34% coverage in the Reddit audit). Today `checkDrift` runs once from a CLI and reports only colours.

**Idea.** Attach a source to a project: a DTCG/Tokens Studio JSON (upload, public URL or a public GitHub path), or CSS variables. Every monitor check also scores the live page against the source and reports: **coverage** (share of rendered colour, size, spacing and radius values that match a token), **off-token values** ranked by area and count with the nearest token, **unused tokens** (defined, never rendered), and the trend over time.

**Who pays.** Design-system teams, and agencies handing over a system that must stay intact.

**How it works.**
- Source parsing: reuse `loadTokens` in `src/lint.js` (DTCG, flat JSON, Tailwind config partial, CSS variables). Matching: reuse the nearest-token idea in `src/drift.js` (`findNearest`, `checkDrift`) with OKLab and extend it beyond colour to sizes, spacing, radii and shadows using the normalised snapshot fields.
- Runs inside the Stream E worker immediately after `toSnapshot`; it needs no extra browser pass, so it adds no credit cost.
- Figma note: the Figma Variables REST API is, to my knowledge, limited to Enterprise orgs. Verify before promising a Figma connection; v1 supports exported DTCG (Tokens Studio, Figma plugin exports) and CSS variable files.
- Store results in `monitor_checks.note`/a new `source_scores` table; trend chart reads it.

**Effort.** M. About 3 days after monitors land.

**Credits.** **0 extra** on a monitor check; a manual re-score is 1.

**Free vs Pro.** Free: one-off score of one run against an uploaded file (the CLI already does this free). Pro: continuous, trend, alerts on coverage drops, unused-token report, 10 projects.

**Why it is better.** Dembrandt's `--tokens` is a one-shot CI exit code. This is a continuous score with a trend and a defined-but-unused list, hosted and cheap.

**UI concept.** A bento row: a large light-purple card with a big "71% on-token" number and a lime sparkline of the last 90 days; a second card "Off-token values" with a bar list (`#6b4fe0`, 3.2% of area, nearest `--color-primary`, 1.8 dE) and a purple "Copy fix list" button; a third small card "11 tokens never used".

---

### 6. Audit Pack (multi-page crawl, cleanup plan, client share link)

**Problem.** Agencies audit inherited sites by hand. The CLI has `src/multipage.js` and `computeCrossPageConsistency` but outputs files, not a deliverable.

**Idea.** One run crawls up to 5 canonical pages and produces a client-ready report: grade (from `src/formatters/grade.js`), a **cleanup plan** ("11 greys can merge into 4; 7 button styles can merge into 3; 5 failing contrast pairs with a passing replacement"), an inconsistency map across pages, voice and motion notes, and a share link with an expiry. PDF export through the existing `website/lib/pdf.js`.

**Who pays.** Freelancers and small agencies; this is the buyer the Cloud plan names. It is also the feature that justifies a later Agency tier (white-label).

**How it works.**
- Reuse `crawlCanonicalPages` and `computeCrossPageConsistency` in `src/multipage.js`, `src/extractors/component-clusters.js`, `src/extractors/color-ramps.js`, `src/extractors/a11y-remediation.js` (`remediateFailingPairs`), `src/formatters/grade.js`, `src/formatters/brand-book.js`, `src/extractors/voice.js`, and `src/pdf.js`.
- New `src/audit/plan.js` (MIT): merges near-duplicate colours greedily in OKLab and predicts the affected area share from `colors.all[].areaShare`; groups button/card variants by cluster and proposes canonical ones.
- Every navigation passes the request guard from Stream A; per-host politeness cap from the Cloud plan applies.
- Sharing reuses the `shares` table with a new kind `audit` and an `expires_at`.

**Effort.** M. About 4 days, mostly the cleanup-plan quality and the report layout.

**Credits.** **1 per page, 3 to 5 per audit.** Preview of the first page is free for signed-in users.

**Free vs Pro.** Free: 1-page audit summary within the 3 lifetime runs. Pro: full multi-page audit, PDF, share link with expiry, "made with designlang" footer. A footer-free, branded report is the trigger for a future Agency plan; do not sell it before it exists.

**Why it is better.** The incumbents sell this as hours of consulting (Dembrandt's fixed-price two-day audit). The CLI can already collect the data; the cleanup plan and the link are what make it a deliverable.

**UI concept.** A report page: a navy hero card with the site and a lime grade badge ("B+ 82"); a light-purple "Cleanup plan" card with a before/after swatch grid (11 -> 4 greys); a white card showing a pages-by-components heat grid; a "Share with client" button revealing an expiring link and a "Download PDF" lime button.

---

### 7. Competitor Watch digest and trend charts

**Problem.** Generic page monitors send screenshot diffs (E). Nobody reports "competitor X moved 8 dE away from your palette".

**Idea.** A project type, **Watchlist**: add up to 10 competitor sites, get one weekly email and a page with per-site trend charts (palette distance, type pairing changes, motion, score), a "who moved this month" ranking, and a similarity map to your own system.

**How it works.** Reuse monitors, `src/dna/` (`designVector`, `distance`) for "distance from you and from last month", `src/formatters/battle.js`/`src/multibrand.js` for the comparison layout, and the daily digest in Stream E. **Effort** M. **Credits** ride monitor checks (1 per site per check); a watchlist of 10 weekly sites is about 45 credits a month. **Free vs Pro:** Pro only (monitors are Pro). **Why not now:** it needs monitors in production first, and the digest competes for the 100 emails a day on Resend's free tier.

**UI concept.** A bento of small multiples: one card per competitor with a mini lime sparkline and a swatch strip; a wide purple-tint "Biggest mover" card with before/after swatches.

---

### 8. A11y regression lane

**Problem.** The EAA clock, and "published a statement then stopped checking" (F). `extractAccessibility` and `remediateFailingPairs` already produce failing pairs with fixes.

**Idea.** Track the set of failing contrast pairs per snapshot and alert only on **new** failures, with the passing replacement from `remediateFailingPairs`. A trend of pairs failing per month.

**How it works.** Today the planned snapshot keeps `scores.a11y` only. Add `a11y: { failing: [{ fg, bg, ratio, context }], counts }` to schema v1 so the diff can say "3 new AA failures" instead of "a11y score fell". **Effort** S, almost all of it is deciding the schema now. **Credits** 0. **Free vs Pro:** Pro alert; Free sees the list. **Why it is not its own release:** it is a lane in the diff, not a product. Honest caveat: this is contrast and the other signals designlang extracts, not a full WCAG audit; do not market it as compliance.

**UI concept.** A card in the alert email and the compare page: "New AA failures: 3", each with two swatches, the ratio and a lime "Use #5b3fc0 instead (7.1:1)".

---

### 9. Motion and voice drift lanes

**Problem.** Brand teams track colour and type; nobody tracks motion language or copy tone. designlang is the only extractor with `src/extractors/motion.js`, `motion-choreography.js`, `motion-runtime.js` and `src/extractors/voice.js`.

**Idea.** Add `motion.choreography` and a compact `voice` summary (tone label, CTA verb set, person pronoun, heading style) to the snapshot, and diff them. Alert examples: "CTA verbs shifted from 'Get' to 'Start'", "Hero reveal went from 400 ms ease-out to 700 ms spring".

**How it works.** Snapshot schema addition plus two small comparators in `src/snapshot/diff.js`. **Effort** S. **Credits** 0. **Free vs Pro:** shown in the diff for everyone, alerts for Pro. **Risk:** voice is a heuristic (`pickTone` is a keyword scorer); report it as "observed copy changes", not a verdict, and hold back single-word flaps with the same confirm rule as the rest of the engine.

**UI concept.** Two thin lanes under the colour/type diff: a motion lane with before/after easing curves drawn as small SVG paths, and a voice lane with CTA chips crossed out and added.

---

### 10. Chrome extension "Save to Vault"

**Problem.** The hosted crawler cannot see logged-in apps; Dembrandt needs `--login` in a terminal. Token Drift already exists as an extension for one-page audits.

**Idea.** Extract in the user's own browser session (so it works behind a login and on staging) and upload only the 10 to 15 KB canonical snapshot.

**How it works.** The computed-style collection in `src/crawler.js` is a `page.evaluate` payload and would need to be packaged as a content script that returns the same raw data to a bundled copy of the extractors. That is the hard part: the extractors run in Node. **Effort** L, plus extension-store review. **Credits** 0 (no server browser), but it counts against the snapshot limits. **Why later:** value is real but the engineering is the largest on the list, and the SSRF risk disappears (nothing is fetched server-side), which makes it a good R3 project.

**UI concept.** A popup: current site, a lime "Save to Vault" button, a project picker, and a mini preview of the five main colours.

---

### 11. Rebrand codemod (theme-swap a codebase)

**Problem.** `src/recolor.js`, `src/apply.js` and `src/formatters/theme-swap.js` swap palettes in an output, not in a repo.

**Idea.** `designlang rebrand --from <snapshot> --to <snapshot>` maps old to new tokens and rewrites hardcoded values and Tailwind classes in a repo, as a patch. The Vault holds both systems and the saved mapping. It is the inverse of feature 2: check finds off-brand values, rebrand swaps a whole brand.

**How it works.** Reuse feature 2's scanner and fixer and `recolorDesign`. Run locally, so code never uploads. **Effort** L, because mapping quality across non-colour tokens is hard. **Credits** 0. **Free vs Pro:** the CLI is free; the Vault holds saved mappings. **Why later:** high risk of bad rewrites, and it depends on feature 2 being solid.

**UI concept.** A two-column swatch mapper with arrows (old to new), a lime "Preview patch" button and a count of files touched.

---

### 12. Health timeline

**Problem.** `scoreDesignSystem` gives a number per run; the Vault will have many runs.

**Idea.** A line chart of overall score, colour discipline and a11y over snapshots with annotations where the diff engine marked a major change. **Effort** S, a chart on the project page. **Credits** 0. **Free vs Pro:** last 5 points free, full history Pro. **Novelty** is low; it is a free rider on Release 1 and should not be marketed as a feature.

---

## 3. Recommendation

### 3.1 Add to Release 1 now (3 features)

**1. Brand Context Server.** The strongest need in the research (agents ignore tokens, MCP-to-file gives access not understanding) meets the biggest price gap ($399 and $49 per editor, 500 calls, 6 calls). It reuses `src/mcp/tools.js` and `resources.js` and the Vault bundle, costs no browser time, and makes the Vault the thing an AI reads on every prompt. This is the feature that turns "history" into "protection".

**2. Brand Check.** The community's own answer ("lint, don't rely on the agent") with an engine nobody else has: reference = the live site, OKLab matching, motion tokens, autofix, and an MCP tool so the agent checks itself. The CLI half is free and MIT; the hosted project and the CI annotation are the paid half. It also gives Pro users a daily reason to open the product, which monitors alone do not.

**3. Public Design Changelog.** Smallest effort (S) and the only feature that sells itself: every log is a public, indexable page with a backlink and an RSS feed, built from monitor output that Release 1 already produces. It also fixes the empty-room problem on `/drift` by giving that plumbing a user-facing form.

**Do now at zero cost:** put `a11y.failing`, `voice` and `motion.choreography` into snapshot schema v1 (features 8 and 9). Adding fields later means older snapshots cannot be diffed on them, so this is a one-time decision for Stream B.

### 3.2 Streams and interfaces

Two new streams on top of the five in the Release 1 plan. They own new files only.

**Stream F: Agent surface (features 1 and 2).**
- Owns: migration `20261110000300_context.sql` (`context_keys`, monthly call counter); `src/check/**` and `tests/check/**`; `src/mcp/hosted.js`; `website/app/api/mcp/route.js`; `website/app/api/check/route.js`; `website/lib/context/**`; `website/app/vault/[project]/connect/**` (the connect tile).
- Depends on: B (`src/snapshot/color.js`, `toSnapshot`), D (`bundle.json.gz` must include `design.md` and the four `formatAgentRules` files, and the project/snapshot tables), A (`assertPublicUrl` for the optional `check_url`).
- Frozen interface from B: an OKLab helper `deltaE(hexA, hexB) -> number` exported from `src/snapshot/color.js`.
- Frozen interface to D: bundle keys `{ designMd, agentRules: {path: content}, cssVars, tailwindV4, tokens }`.
- Estimate: 4 to 5 days.

**Stream G: Public log (feature 3).**
- Owns: `src/snapshot/narrate.js`; `website/app/log/**`; a small migration (`public_logs`) numbered after F's.
- Depends on: D (shares/snapshots), E (`monitor_checks`, `alerts.summary` shape), B (`diffSnapshots`).
- Estimate: 1.5 days.

Both can start now against stubs and fixtures; they merge after D and E, in the order D, E, F, G. The cut line: if time is short, cut G first, then the `check_url` tool, then the CLI half of F; keep the MCP route and `check_code`.

### 3.3 Next 3 for Release 2

**4. Preview Gate.** The agency and team buyer. It depends on API keys and the Vault upload endpoint, which the Cloud plan already schedules for Release 2, and it is where the Dembrandt Action competes head-on.

**5. Source-of-Truth Drift.** Directly answers the "34% coverage" story and turns the monitor into a *design-system health* tool for teams that already have tokens. No extra credits.

**6. Audit Pack.** The first honest reason to introduce an Agency plan: client-ready, shareable, and sold by the page. Build the cleanup plan first, since it is the part that shows value; hold the white-label until the plan exists.

Later: Competitor Watch (7), Chrome extension (10), Rebrand codemod (11).

### 3.4 Risks to check before building

- **Prompt injection through extracted text** (feature 1). Feature 1's security note says how. This is the main security risk of the whole plan and needs a test before launch.
- **False positives in Brand Check.** Publish the rate on the fixture repos. If it is high the feature will be turned off.
- **Third-party sites in public logs.** Default unlisted, domain verification to list, `/bot` opt-out honoured.
- **Dembrandt can copy any of this.** Its MCP is local and its hosted app is a beta; assume a hosted MCP is on its roadmap. The defence is shipping first and having the check loop, which is harder than the transport.
- **Email volume.** Digest features share Resend's 100/day free limit with monitor alerts. Watch it before shipping feature 7.
- **Numbers.** Competitor prices above are from public pages on 2026-11-03 and several sources conflict (marked). Do not quote them in marketing without re-checking.

### 3.5 Positioning statement

designlang is the only tool that turns any live website into a design system your AI coding agent has to follow. Point it at a site and it extracts the real tokens, motion and voice in seconds; keep them in a Vault that remembers every version; serve them to Claude Code or Cursor over MCP on every prompt; check every line the agent writes against them, with a fix for each miss; and get a noise-free alert, or a public changelog, the moment the live site moves. Others hand your agent a design file and hope. designlang gives it the current brand, proves what it wrote matches, and tells you when reality drifts. $9 a month, and the extractor, diff engine and checker stay free and open source.

---

## 4. Sources

All accessed 2026-11-03. Reddit was read through an archive mirror, not reddit.com.

- r/FigmaDesign thread (mirror): https://reddit.sentinel-team.org/posts/1thepzu/snapshots/2026-05-20T09%3A21%3A08.386377Z
- dev.to, agent guesses design tokens: https://dev.to/karthikeyan_sridhar_ecc11/my-ai-agent-guesses-design-tokens-repeatedly-mcp-doesnt-fix-it-either-570m
- Builder.io, agents and design systems: https://www.builder.io/blog/how-to-make-ai-agents-follow-your-design-system
- Cursor for designers: https://cursor.com/for/designers
- Cursor brand-consistency rules guide: https://www.aibrandkits.com/blog/best-cursor-rules-brand-consistency-2026
- Google DESIGN.md: https://the-decoder.com/googles-open-source-design-md-gives-ai-agents-a-prompt-ready-blueprint-for-brand-consistent-design/ and https://dev.to/stevengonsalvez/google-stitch-ai-native-ui-design-that-actually-understands-your-design-system-58f2
- Dembrandt README: https://github.com/dembrandt/dembrandt ; app: https://www.dembrandt.com/app ; Explorer: https://www.dembrandt.com/explorer/cursor
- Figma MCP limits: https://developers.figma.com/docs/figma-mcp-server/rate-limits-access/ and https://docs.replit.com/replitai/mcp/figma
- zeroheight pricing: https://www.zeroheight.com/pricing
- Supernova pricing: https://www.supernova.io/pricing
- Tokens Studio pricing: https://tokens.studio/pricing
- Lovable Design Systems: https://www.createwith.com/tool/lovable/updates/lovable-design-systems-bring-brand-consistency-to-every-paid-plan
- Brandfetch pricing (conflicting): https://pricingsaas.com/companies/brandfetch and https://geekflare.com/guides/best-brand-apis-for-businesses/
- Design drift: https://figr.design/blog/figma-design-system-drift and https://atomize.tools/blog/find-untokenized-values-figma/
- Visual testing pricing (conflicting, partly rival-authored): https://argos-ci.com/blog/visual-testing-pricing and https://Chromatic.com/compare/percy
- Competitor monitoring: https://visualping.io/blog/carefully-monitor-competitors and https://www.panoramata.co/help-faq/competitor-change-website
- Brand changelogs: https://brandyhq.com/feature/brand-evolutions-and-changelog/ and https://www.producthunt.com/products/logify-3
- Project Wallace: https://projectwallace.com/
- EAA enforcement: https://www.levelaccess.com/blog/eaa-compliance-in-2026-how-enforcement-has-evolved-and-what-to-expect-next/ and https://pagecrawl.io/blog/european-accessibility-act-compliance-monitoring-wcag.md
- Brand audit guidance: https://designshack.net/articles/ux-design/visual-design-audit-guide/
