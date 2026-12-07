# Premium extraction research (2026-11-03)

Status: research and proposal. No product code. It extends `2026-11-03-designlang-cloud.md` (Release 1: Vault, diff, monitors, credits, $9 Pro with 200 credits) and `2026-11-03-designlang-novel-features.md` (Brand Context Server, Brand Check, changelog, drift), and builds on `2026-11-03-dembrandt-parity.md`.

Rule applied throughout: the free MIT CLI keeps every current extractor and anything cheap, deterministic and local. Pro gets what needs our servers, AI, a stored corpus or stored history.

## 0. Summary

1. The market has many extractors (Dembrandt, Brand.dev Styleguide, Firecrawl `branding`, Design Memory, Chrome extensions). They all stop at "here are the tokens". Nobody I found offers **proof** (does the rebuilt UI match?), **measurement** (how much of this CSS is actually tokenised?), or **mapping** (which of my existing components is this?). Those three are the gap.
2. Several ideas on the brief are already in the free CLI, so they are not premium: `zindex.js`, `form-states.js` (forms, empty/error/loading placeholders, toast lib), `imagery-style.js`, `icon-system.js` (heuristic), `layout.js`, `css-health.js` (coverage-based CSS audit), `perf.js`, `stack-intel.js`, `token-sources.js` (stylesheet-level provenance), `a11y-remediation.js`, `formatters/storybook.js`, `formatters/brand-book.js`. Premium versions must go deeper (rule level, versioned, history, AI, corpus) or they should stay free.
3. 20 new ideas scored below (16 Pro, 4 free-CLI). Together with the 10 planned items, the recommendation is three waves and three headlines:
   - **Headline A: Design Debt Score** (with a consolidation plan, then a cleanup PR).
   - **Headline B: Verified Clone** (UI kit plus a render-diff-repair loop that outputs a fidelity score).
   - **Headline C: Design Time Machine** (Wayback history, then a living docs site).
4. AI cost is the margin risk, not the VM. At $9 and 200 credits, AI-heavy features must cost 3 to 10 credits and be cached per snapshot (section 6).

## 1. Research

### 1.1 Method and honesty note

I ran about 20 web searches and fetched two pages in full. Direct Reddit, Hacker News and Slack/Discord threads were thin in the search index: the only first-hand comments I could cite are a Reddit thread (via a mirror) and Show HN mirrors with no comments. Treat "what people say" below as vendor docs, blog posts and a few user remarks, not a survey. Vendor numbers (accuracy, coverage) are marketing unless an independent source is named. Nothing here was checked against a paid account of any product.

### 1.2 What the market does today

| Product | What it extracts or does | Gap relevant to us | Source |
|---|---|---|---|
| Dembrandt (MIT CLI, paid web app) | Logo, colours, type, borders, DTCG, DESIGN.md, MCP, drift exit codes, crawl merge, `--wcag` | Hosted app has drift and history; no verification, no coverage score | [GitHub](https://github.com/dembrandt/dembrandt), [Menon Lab](https://themenonlab.blog/blog/dembrandt-extract-website-design-system-tokens-cli), [Brightcoding](https://blog.brightcoding.dev/2026/09/20/dembrandtdembrandt-extract-design-tokens-from-any-website) |
| Brand.dev | `/brand/styleguide`: colours, type, spacing, shadows, component styles; beta; pair with Brand API for a brand kit | Per-call API, no rationale or code output | [API ref](https://docs.brand.dev/api-reference/screenshot-styleguide/extract-design-system-and-styleguide-from-website), [kit guide](https://docs.brand.dev/guides/use-cases/automating-brand-kits) |
| Brandfetch | Logos (SVG/PNG, themed), colours with roles, fonts, firmographics; separate Brand Context API (voice, mission, positioning); pre-indexed, `qualityScore` | Coverage uneven, logos missing for some domains; no component or token depth | [Brand API](https://brandfetch.com/developers/brand-api.md), [vs Firecrawl](https://docs.brandfetch.com/comparisons/firecrawl) |
| Firecrawl `branding` | One-call profile: logo, colours, fonts, typography, spacing, button styles, light/dark; v2 improved logo detection (Wix, Framer); DESIGN.md skill | Single page, surface depth | [Glossary](https://www.firecrawl.dev/glossary/web-extraction-apis/extract-website-branding), [v2 post](https://www.plushcap.com/content/firecrawl/blog/firecrawl-branding-format-v2-improved-logo-extraction) |
| Design Memory (Show HN) | Playwright deterministic tokens plus LLM for recipes and layout; folder of markdown; multi-page merge and diff | Self-reported weakness: selector heuristics, varies on dynamic sites, needs an API key | [HN Showcase](https://hnshowcase.com/post/47026620/design-memory-extract-design-systems-from-live-websites-via-) |
| Chrome extensions (DesignDNA, DESIGN.md Inspector) | One-click extraction for agents | Local only, no history | [DesignDNA](https://chromewebstore.google.com/detail/aminpdcpfgoncbefdaemiabmalfckfcd), [Inspector](https://chromeboard.com/extension/designmd-inspector-epjfmkfakeffbidacbkpalcioflhaldm) |
| Project Wallace / CSS Stats | Specificity, `!important`, unique colours and font sizes, CSS coverage viewer, design-tokens candidate extractor, stylelint rules | Numbers without design meaning; no tokenised-share score | [Site](https://projectwallace.com/), [OpenReplay walkthrough](https://blog.openreplay.com/audit-stylesheet-project-wallace/), [Jan 2025 notes](https://www.projectwallace.com/blog/january-2025-release-notes) |
| Wappalyzer / BuiltWith | Signature-based tech detection (about 4.5k vs 50k+ technologies per reviewers) | Stale after removals, weak on versions, only public front-end signals | [Seomator](https://seomator.com/blog/wappalyzer-alternatives), [Bloomberry](https://bloomberry.com/blog/i-tried-6-wappalyzer-alternatives-these-are-the-few-i-liked/), [DEV](https://dev.to/detectzestack/why-single-layer-tech-detection-misses-half-the-stack-and-how-to-fix-it-57nn) |
| html.to.design | Web page to editable Figma layers; v2 adds bulk, multi-viewport, themes, auto text and colour styles; about 250k users (vendor), 4.9 on 15 Product Hunt reviews | Layers and styles, not a token architecture; I found no detail on variables or auto layout | [Product Hunt](https://www.producthunt.com/products/html-to-design/reviews), [Divriots](https://divriots.com/blog/html_to_design_reaches_250k_users) |
| Builder.io Visual Copilot, Locofy, Anima | Figma to code; Builder claims about 70% auto-mapping of Figma components to repo components (vendor figure) | Independent reviews: 70-80% code accuracy, 20-30% of saved time goes to cleanup, tools often generate new components instead of using yours | [Builder](https://www.builder.io/design-system-intelligence), [DEV test](https://dev.to/emma_schmidt_/i-tested-5-design-to-code-ai-tools-for-30-days-heres-what-actually-works-2p2d), [guide](https://vibe-compare.pages.dev/guides/design-to-code/) |
| v0, Lovable, Bolt "clone this" | Screenshot or URL to app | Benchmarks say pixel-perfect transfer is not realistic; tools differ in how they group components; users work around it by pasting a text description of the screenshot | [AIMultiple](https://research.aimultiple.com/screenshot-to-code), [r/nocode](https://cal1.lr.ggtyler.dev/r/nocode/comments/1itruan/loveabledev_review) |
| Supernova, zeroheight, Specify, Tokens Studio, Knapsack | Token and docs platforms: Figma/Tokens Studio/Style Dictionary import, docs blocks, GitHub sync, roles, themes | Sync is one-way or manual; Tokens Studio output needs reformatting for DTCG tools; they document a system you already built, none reconstruct one from a live site | [zeroheight](https://help.zeroheight.com/hc/en-us/articles/35886932187675-Convert-design-token-sets-to-use-zeroheight-tokens-manager), [Kolibri pain points](https://kolibri-sync.gitbook.io/kolibri-sync/3.-theoretical-background/3.7-existing-approaches-and-pain-points), [Specify](https://specifyapp.com/for-designers), [Knapsack](https://docs.knapsack.cloud/) |
| Stark | Figma contrast, APCA beta, colour-blindness simulation | Design-file level; shows the ratio and leaves the fix to you | [Stark APCA](https://getstark.co/blog/stark-APCA-beta), [Figma blog](https://www.figma.com/blog/design-for-everyone-with-these-accessibility-focused-plugins/) |
| Supernova / Figma analytics | Adoption metrics from Figma component instances | Pinterest says Figma files are noisy and cover a small share of real UI; code and rendered truth are better signals | [Pinterest](https://www.figma.com/blog/how-pinterests-design-systems-team-measures-adoption/), [Supernova](https://www.supernova.io/blog/9-design-system-metrics-that-matter) |

### 1.3 Needs by audience (evidence and inference)

| Audience | What they wish for | Evidence | Maps to |
|---|---|---|---|
| AI-coding users | Agents ignore the design system because they cannot read it; vague rules fail, explicit precedence works; DESIGN.md in CI as a living constraint | [DesignxMachine](https://designxmachine.beehiiv.com/p/what-is-design-md-and-why-your-ai-coding-agent-needs-it), [Better Stack](https://betterstack.com/community/guides/ai/design-md-ai/), [DEV skill](https://dev.to/jaywalkernotawhitewalker/stop-your-ai-agent-from-generating-generic-ui-introducing-the-design-system-skill-2o2n) | N6, N7, N2 |
| AI-coding users | Cheaper runs: a Reddit commenter on an extraction plugin said it burns many tokens; another asked whether it works behind logins (no answer in the thread) | [Reddit mirror](https://reddit.sentinel-team.org/posts/1sm23sp/snapshots/2026-04-18T01%3A10%3A06.838236Z) | deterministic first, N16 |
| AI-coding users | "Useful for initialisation, not pixel-perfect" is the stated limit of existing extract skills | [skills.sh](https://www.skills.sh/arvindrk/extract-design-system/extract-design-system) | N7 |
| Front-end devs | Know how much CSS is really tokenised: OverlayQA scanned 375 production sites, 40.4% average token coverage, 7.5% above 90%, about 47 hardcoded values per site, 93% had a token system (vendor study, treat with caution) | [OverlayQA](https://hn.jakechampion.name/reader/https://overlayqa.com/blog/design-token-drift-study/), [coverage metrics](https://designsystemproblems.pages.dev/token-management/token-coverage-metrics) | N2, N1 |
| Front-end devs | Specificity and `!important` visibility with meaning | Project Wallace stylelint rules cap specificity | N1 |
| Designers | Editable Figma from the live site; styles generated automatically; bulk and multi-viewport | html.to.design v2 | P2, P6 |
| Design-system teams | One-way sync and manual handoff are the recurring complaints; need DTCG-conformant output | zeroheight, Kolibri, Specify | P9, P6, N12 |
| Agencies | Inherit or audit a client site; need a client-ready doc, not JSON | Inference (no direct thread found); Knapsack and Frontify sell this as authored docs | N4, N12, N14 |
| Brand teams | Logos, colours, fonts with usage rules and consistency across properties; Brandfetch sells Brand Context separately | Brandfetch docs; Frontify builds guidelines manually | N4, N5, N14 |
| Competitive analysts | Tech detection with versions and fresher than BuiltWith | Seomator, Bloomberry reviews | N8 |
| Accessibility leads | Fixes rather than ratios; reflow and zoom, not only contrast | Stark limits; WCAG 2.2 | N19, N11 |

## 2. Planned items (baseline)

P1 deep crawl with component inventory, P2 responsive multi-viewport, P3 interaction capture, P4 Wayback time machine, P5 UI kit to React/shadcn, P6 Figma UI kit, P7 font identification and licensing, P8 asset pack, P9 token architecture rebuild with dark-mode generation, P10 priority queue.

Notes from the research on these:
- **P1 credit trap.** At 1 credit per page, a 200-page crawl uses the whole month. Needs a crawl-specific price (for example 0.25 credit per page after the first 10, sampled by template cluster) before launch.
- **P6 competes with a 250k-user incumbent** (html.to.design). Differentiate on tokens and variables (P9 output), not on layers.
- **P7 licensing claims carry legal risk.** Report what the font file's name table and the foundry's public page say, with a "verify before use" label.
- **P8** overlaps free Brandfetch and Logo.dev tiers. Keep it small (S) and bundle it, do not market it.

## 3. New ideas

Each: what it is, why, how it works on our VM, cost, fit.

**N1. Rule-level provenance and source maps.** For every top token, record the winning CSS rule (file, selector, specificity, layer, media), the var() chain, whether `!important` or inline wins, and, when a source map is public, the original source file and line. Why: Project Wallace shows specificity but not meaning; the free `token-sources.js` only names the stylesheet URL. Enables "change this token" instructions and the cleanup PR (N2). How: CDP `CSS.getMatchedStylesForNode` on sampled nodes (not all 5,000), source-map fetch capped. Cost: M (extra CDP round trips, about 2-5 s). Pro because of CDP depth and storage in the Vault.

**N2. Design debt score, token coverage and consolidation plan.** Declared tokens (from `semantic-vars.js`) versus computed values: share of colours, spacing, radii, type that resolve to a token; hardcoded value inventory; near-duplicates ("14 greys within dE 3 of 6 greys"); a minimal scale with a visual-diff-verified safe merge map. Output: score 0-100, per-category, a ranked fix list. v2: a GitHub app that opens a cleanup PR for repos you own (sites you do not own get a manifest, not a PR). Why: OverlayQA numbers show the gap is real, and nobody sells the score as a trendable metric. Free CLI keeps raw extraction; the score, the plan and history are Pro. AI only to name merged tokens.

**N3. Benchmark percentiles against a corpus.** "Your spacing consistency is p72 of 10k sites; your grey count is p15." Bootstrap from public HTTP Archive and Web Almanac aggregates, then from our own public-site extractions (public sites only, aggregates only, opt-out honoured). Cold start is the risk, hence L and low priority.

**N4. AI brand guidelines writer.** Turns a snapshot into a guidelines document with rationale: why this type pairing works (x-height, contrast of classification), colour roles and usage ratios (60/30/10 measured, see N18), logo clear-space (N5), voice do and don't from `voice.js`, motion character. White-label PDF and HTML. The deterministic `brand-book.js` stays free; the AI narrative and branding are Pro. Guardrail: every claim must cite a measured value, otherwise the model drops it. Medium AI cost, cache per snapshot hash.

**N5. Logo kit.** Detect variants (full, mark only, stacked, mono, reversed), compute clear-space and minimum size from surrounding whitespace, vectorise raster logos, normalise SVG (viewBox, strip metadata), emit light and dark. Dembrandt's logo module is large; ours is partial (zone scoring open per the parity doc). Trademark note: package for the owner's use, never "download any brand's logo" marketing.

**N6. Component Mapper.** Given a snapshot and either your repo (read-only GitHub app) or a library (shadcn, MUI, Radix, Chakra), map each extracted component cluster to the closest existing component, list prop and variant differences, and generate a patch plan that reuses yours. Why: reviews of design-to-code tools say they generate new components rather than reuse yours; Builder claims about 70% mapping on Figma-to-repo (vendor figure), and nobody maps from a live site. Needs AI to read repo components (high AI cost) so price at 5 credits and cache by repo commit.

**N7. Fidelity loop.** Generate (P5), render in the VM, compare against the source (pixel diff plus token diff via the free `fidelity/` and `verify/` modules), feed the failing regions to a model, repeat up to N rounds, output a score and a before/after. Why: benchmarks say clone tools are not pixel-accurate; the user workaround is manual prompting. This is the "proof" feature. Costs: high AI and VM (3 renders per round); cap at 3 rounds and one page or one section per run (10 credits). Scope tightly: single page, no auth, static content.

**N8. Stack X-ray with versions and exact icon-library match.** Versions via bundle and chunk fingerprints and package banner comments (React, Next, Tailwind, Radix, shadcn, Bootstrap, icon packs), checked against npm release dates; exact icon identification by hashing normalised SVG path data against an index of Lucide, Heroicons, Phosphor, Tabler and Feather that we build on the server (the free `icon-system.js` explicitly says it cannot ship the libraries). Why: reviewers say Wappalyzer and BuiltWith are weak on versions and stale. The index is maintained server-side, which is why it is Pro.

**N9. Content design system.** Microcopy patterns: button verbs and casing, error and empty-state phrasing, number, date and currency formats, punctuation, tone sliders, reading level, forbidden words; exports a content style guide and a lint rule set. Extends `voice.js`. Medium AI cost; deterministic features (casing, verb frequency) stay free.

**N10. Edge-state capture.** 404 and 500 pages, client-side form validation messages (focus and blur only, never submit to a server), empty and loading states from skeleton selectors, print stylesheet, `prefers-reduced-motion` variants. Safety: no form POSTs, no payment or auth paths, honour robots. Complements P3.

**N11. Robustness matrix.** Re-render under RTL (`dir=rtl`), 200% text zoom, 320 px reflow (WCAG 1.4.10), forced-colors, reduced motion, dark, high contrast, and a long-string stress test; report breakage per component with screenshots. Why: Stark-class tools check the design file, not the shipped page. Cost: 6-8 renders, so Pro and about 3 credits.

**N12. Hosted docs or Storybook site.** From a snapshot, publish `slug.designlang.app`: tokens, components with live previews, usage, version history from the Vault, custom domain on higher plans. The free CLI already emits a Storybook project; hosting, versioning and sharing are Pro. Competes with zeroheight and Knapsack on price and zero authoring. Static output, low infra.

**N13. Art direction and image treatment.** Download a sample of hero and card images, run a vision model for crop ratios, subject, colour grade, grain, duotone, overlay gradients, corner radius, plus an on-brand image-prompt snippet. Replaces the URL-only `imagery-style.js` heuristic. Medium AI cost.

**N14. Estate consistency.** Brand teams run many properties (marketing, app, docs, blog, regional). Discover subdomains (certificate transparency logs, sitemaps), pick a golden reference, score every property for deviation, show outliers per token. Uses P1 crawl and `component-consistency.js`. Heavy on VM time, so gate by plan.

**N15. Style archetype and similar sites.** Embed a system's tokens and component stats; label archetypes (Swiss, brutalist, soft-SaaS, editorial) and nearest known design systems (Material, Carbon, Polaris, Radix). Needs the corpus from N3. Keep embeddings small (256 dimensions) so the free Supabase tier and the VM disk are enough.

**N16. Authenticated extraction.** The free CLI already has `--cookie`, `--cookie-file`, `--header`; parity doc lists basic-auth and interactive login as open. Free local keeps working. Hosted: accept a session cookie for one run, hold it in memory only, never persist, never store credentials, never automate login on the user's behalf. Risk: highest legal and security surface in this list.

**N17. Design weight report.** Bytes by font family and weight (and which weights are never used), CSS bytes, unused CSS by token family, image treatment cost, estimated savings from consolidating tokens. Mostly extends `css-health.js` and `perf.js`. Use bytes, not timings, because timings on a shared ARM VM are noisy. Free CLI; Pro adds trends through monitors.

**N18. Colour usage ratios and roles.** Area-weighted share per colour (the crawler already has area share), 60/30/10 classification, role by context, harmony class. Cheap and deterministic, so Free.

**N19. Colour-vision simulation and WCAG 2.2 pack.** Protanopia, deuteranopia, tritanopia, achromatopsia previews of the palette and key states; target size 2.5.8, focus not obscured, APCA beside WCAG 2 contrast, with token patches from `a11y-remediation.js`. Pure maths plus axe-core, so Free.

**N20. Layout system.** Container max-widths, column counts and gutters, section padding scale, vertical rhythm, aspect ratios; emits a Tailwind container config. Extends `layout.js`, deterministic, Free.

### Evaluated and parked

| Idea | Verdict |
|---|---|
| z-index and elevation system | Already free (`zindex.js`). Extend there, not premium. |
| Form patterns | Already free (`form-states.js`). Validation messages covered by N10. |
| Motion personality | `motion-choreography.js` exists. Add a label in the free CLI; no premium case. |
| Email templates of the brand | No public source to extract from. Better as an output: an MJML or React Email kit built from tokens with email-safe fallbacks. Low value, small effort, revisit only if asked. |
| Tailwind config recovery (rebuild the site's own config from class names) | Worth a small free CLI feature; not premium. |
| Hosted "ask the system" chat | Cloud plan says BYO key only; free `chat.js` already exists. Skip. |
| Perf timings and Core Web Vitals | Noisy on the VM; keep to bytes (N17). |

## 4. Scorecard

Scales: Value 1-5 (user need, using section 1 evidence), Novelty 1-5 (versus competitors found), Effort S/M/L (S under 1 week, M 1-3 weeks, L 4+ weeks for one developer; my estimate), VM cost on the free Ampere A1 (L/M/H), AI cost per run (none, low under about $0.02, med $0.02-0.10, high over $0.10; estimates to validate with real token counts), Fit. Priority = (2 x Value + Novelty - penalty) / effort weight, with penalty 1 for VM High, 1 for AI high, 0.5 for AI med, and weights S 1, M 1.7, L 2.6. Priority favours cheap wins, so waves also use dependencies and strategy (section 5). P rows are planned, N rows are new.

| ID | Idea | Value | Novelty | Effort | VM cost | AI cost | Fit | Priority |
|---|---|---|---|---|---|---|---|---|
| P1 | Deep crawl 50-200 pages + component inventory | 5 | 3 | L | H | none | Pro | 4.6 |
| P2 | Responsive multi-viewport extraction | 4 | 3 | M | M | none | Pro | 6.5 |
| P3 | Interaction capture (menus, modals, scroll to video/code) | 4 | 5 | L | H | low | Pro | 4.6 |
| P4 | Wayback design time machine | 4 | 5 | L | M | none | Pro | 5.0 |
| P5 | UI kit to React/shadcn code | 5 | 3 | L | L | high | Pro | 4.6 |
| P6 | Figma UI kit file | 4 | 3 | L | M | low | Pro | 4.2 |
| P7 | Font identification + licensing | 4 | 4 | M | L | low | Pro | 7.1 |
| P8 | Asset pack | 3 | 2 | S | L | none | Pro | 8.0 |
| P9 | Token architecture rebuild + dark-mode generation | 5 | 4 | L | L | med | Pro | 5.2 |
| P10 | Priority queue | 3 | 1 | M | L | none | Pro (enabler) | 4.1 |
| N1 | Rule-level provenance + source maps | 4 | 4 | M | M | none | Pro | 7.1 |
| N2 | Design debt + token coverage + consolidation plan (+ cleanup PR later) | 5 | 4 | M | L | low | Pro | 8.2 |
| N3 | Benchmark percentiles vs a corpus | 3 | 5 | L | M | none | Pro | 4.2 |
| N4 | AI brand guidelines writer (rationale, 60/30/10, do/don't) | 4 | 3 | M | L | med | Pro | 6.2 |
| N5 | Logo kit (variants, clear-space, min size, vectorise) | 4 | 3 | M | L | low | Pro | 6.5 |
| N6 | Component Mapper to your repo or a library | 5 | 5 | L | L | high | Pro | 5.4 |
| N7 | Fidelity loop (render, diff, repair, score) | 5 | 5 | L | H | high | Pro | 5.0 |
| N8 | Stack X-ray with versions + exact icon-library match | 3 | 3 | M | L | none | Pro | 5.3 |
| N9 | Content design system (microcopy, error/empty copy, tone) | 3 | 4 | M | L | med | Pro | 5.6 |
| N10 | Edge-state capture (404, validation, empty, loading, print) | 3 | 4 | M | M | low | Pro | 5.9 |
| N11 | Robustness matrix (RTL, 200% zoom, 320px reflow, forced-colors, reduced-motion) | 4 | 4 | M | M | none | Pro | 7.1 |
| N12 | Hosted docs / Storybook site from a snapshot | 4 | 4 | L | L | low | Pro | 4.6 |
| N13 | Art direction + image treatment (vision) | 3 | 4 | M | L | med | Pro | 5.6 |
| N14 | Estate consistency across domains and subdomains | 4 | 4 | M | H | low | Pro | 6.5 |
| N15 | Style archetype + similar-site search | 3 | 4 | M | M | low | Pro | 5.9 |
| N16 | Authenticated extraction (ephemeral session) | 4 | 3 | M | L | none | Free local + Pro hosted | 6.5 |
| N17 | Design weight report (font/CSS/image bytes per token) | 3 | 3 | S | L | none | Free (+Pro trend) | 9.0 |
| N18 | Colour usage ratios, roles, 60/30/10 | 3 | 2 | S | L | none | Free | 8.0 |
| N19 | Colour-vision sim + WCAG 2.2 pack | 3 | 2 | S | L | none | Free | 8.0 |
| N20 | Layout system (container, grid, rhythm) | 3 | 3 | M | L | none | Free | 5.3 |


Reading the table: the top of the list is cheap and deterministic (N17, N18, N19, N2, P8). The strategic bets (N6, N7, P5, P3, P1) rank lower on this formula because they are L effort and AI-heavy, and they carry the differentiation, so they go in later waves behind the foundations they depend on.

## 5. Recommended roadmap

Assumes one developer plus AI help and that Cloud Release 1 (Vault, diff, credits, monitors) ships first. Week numbers are targets, not promises.

### Wave 1: measure and trust (about 6 to 8 weeks)

Goal: a reason to subscribe that costs little AI, plus the plumbing later waves need.

| Item | Why now |
|---|---|
| P10 priority queue | Enabler for every heavy job; protects the 3-browser cap |
| P1 deep crawl (sample by template cluster, new credit price) | Foundation for N14 and N2 across pages |
| P2 multi-viewport | Cheap on top of the crawler; feeds N11 |
| N2 debt score, coverage, consolidation plan (report only) | Headline A; deterministic; trendable in the Vault |
| N1 rule-level provenance | Makes N2 actionable; moat in depth |
| P7 font identification (with "verify licence" label) | Brand and agency ask |
| P8 asset pack | Small, rides P1 |
| N8 stack X-ray with versions | Competitive-analyst hook; index is a background job |

Free CLI release in parallel (marketing, no Pro cost): N17 weight report, N18 colour usage, N19 colour-vision and WCAG 2.2, N20 layout system.

### Wave 2: generate and prove (about weeks 8 to 18)

| Item | Why now |
|---|---|
| P9 token architecture rebuild and dark-mode generation | Output quality sets the ceiling for P5 and N7 |
| P5 UI kit to React/shadcn | Needs P9 |
| N7 fidelity loop (single page alpha, 10 credits, 3 rounds) | Headline B; ships only when the score is honest |
| P3 interaction capture | Feeds N7 and N10 |
| P4 Wayback time machine | Headline C; reuses Vault snapshots and diff engine; cap at about 12 captures per site |
| N5 logo kit, N4 guidelines writer | Brand and agency deliverables; reuse N18 and N1 |
| N11 robustness matrix, N10 edge-state capture | Accessibility and QA hook |
| N2 cleanup PR (GitHub app, own repos only) | Completes Headline A |

### Wave 3: moat (week 18 onward)

| Item | Why later |
|---|---|
| N12 hosted docs site | Needs wave 1 and 2 data to be impressive; completes the time-machine story |
| P6 Figma UI kit | Large and contested; build on P9 tokens |
| N6 Component Mapper | High AI cost, needs repo access and trust |
| N3 corpus percentiles, N15 archetypes | Need data volume; start collecting public aggregates from wave 1 |
| N14 estate consistency | Needs P1 at scale and a brand-team customer |
| N13 art direction, N9 content design system | Nice depth, lower evidence |
| N16 hosted authenticated runs | Only with a security review; stay CLI-only until then |

### Three headline features for marketing

1. **Design Debt Score.** "What share of your CSS is really your design system?" A number, a ranked fix list and a trend line. Evidence: published token-coverage gap (40.4% average in one vendor study), no competitor sells it as a score. Demo: run it on a famous site.
2. **Verified Clone.** "A UI kit that comes with a fidelity score." Extract, generate, re-render, repair, score. The honest alternative to "pixel-perfect" claims, which the independent benchmarks say nobody meets. Only claim the number we measure.
3. **Design Time Machine.** "Watch any brand's design system change over ten years." Wayback-based history of tokens, with a shareable timeline and later a living docs site. Highest shareability; no competitor found.

## 6. Cost, risk and pricing notes

- **AI budget.** After about $0.81 payment fee, a $9 plan leaves about $8.2. If the typical subscriber uses 30% of 200 credits (60), keeping AI under about $1.50 per user-month means about $0.025 per used credit on average. So: deterministic features 1 credit per page; N4, N9, N13 about 3 credits; N6 and N7 about 5-10 credits; cache every AI output by snapshot hash so a re-run is free.
- **VM.** The Cloud plan budgets 20 s of one core and about 400 MB per page. N11 (6-8 renders), N7 (3 renders per round), P3 (video encode) and N14 (many pages) break that; they need their own credit price and the P10 queue before launch.
- **Legal.** Font licensing (P7), logos (P5/N5, trademarks), Wayback use (P4, respect Internet Archive terms and rate limits), site monitoring (robots honoured per the Cloud decisions), no stored credentials (N16).
- **Claims.** Do not publish "faster than" or "more accurate than" claims until benchmarked, matching the Cloud decisions. The Brandfetch and Builder.io accuracy numbers above are vendor claims and should not be repeated as fact.
- **Free CLI promise.** Nothing in Pro removes a current extractor. N17-N20 are proposed as free so the promise gets stronger, not weaker.

## 7. Open questions for the owner

1. Is a credit price for crawls (P1) acceptable, given 1 credit per page makes a 200-page crawl a month's allowance?
2. Is a GitHub app with read access to customer repos (N2 PR, N6) in scope for a solo operator, from a security and support view?
3. Can we store public-site aggregates for N3 and N15 under the current Terms (needs the legal review already flagged)?
4. Which AI provider and what monthly AI budget ceiling? Section 6 numbers are estimates until measured.
5. Should N16 stay CLI-only for the first year?

## 8. Sources

Every link used is inline in section 1. Search coverage was limited; the main untested areas are Reddit and HN comment threads, Slack and Discord design-systems communities, and Product Hunt comments on tools other than html.to.design.
