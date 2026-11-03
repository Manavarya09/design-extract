# Dembrandt parity matrix (2026-11-03)

Dembrandt v0.39.2 (MIT, TypeScript, `github.com/dembrandt/dembrandt`) read from a
fresh clone plus dembrandt.com. designlang 13.3.2 plus the changes on this branch.
No Dembrandt code was copied; where an idea was taken, the new file says so in
its header comment.

Legend for "designlang today": **Have** (equal or better), **Partial**, **Gap**
(missing before this branch), **Closed** (built on this branch).

## 1. Extraction

| Capability | Dembrandt (source) | designlang today | Gap | Plan / status |
|---|---|---|---|---|
| Colour palette, perceptual dedupe | `lib/extractors/colors.ts` (delta-E 15 clustering, structural filter for colours on >40% of elements) | `src/extractors/colors.js` clusterColors dE 15, area-weighted | none | Have |
| Primary election | `colors.ts` rule-based election, `semanticEvidence` elected/refused | `colors.js` brandScore (CTA fills, chroma, area, declared vars) | no stated evidence, no brand-metadata inputs | **Closed**: `colors.primary.evidence`, `brandHints` (theme-color, manifest, mask-icon, logo SVG fills), near-black declared vars distrusted |
| Per-token confidence | high/medium/low from usage score | only `primary.confidence` | per-colour confidence | **Closed**: `colors.all[].tokenConfidence {value, level}` |
| Colour occurrences by paint (fill/text/border) | `colors.occurrences` | `colors.all[].contexts`, `areaShare` | counts per paint | Partial; contexts + area kept, per-paint split not added |
| CSS variables to roles | `cssVariables` with scope, palette `tokens` provenance | `variables.js` buckets by name only | no alias resolution, no role mapping | **Closed**: `src/extractors/semantic-vars.js` (alias chains, shadcn HSL triplets, dark pairs, role map, component-scoped names rejected) |
| Gradients | `extractGradients` in `breakpoints.ts` file | `gradients.js`, `background-patterns.js`, `formatters/gradients.js` | none | Have |
| Typography styles | `typography.ts` (context grouping, font files, `font-display`, OpenType features) | `typography.js`, `fonts.js`, `modern-css.js` (variable axes, OT features), type-ratio inference | none | Have |
| Spacing scale | `spacing.ts` | `spacing.js` (`detectScale`) | none | Have |
| Radii | `radius-normalize.ts` | `borders.js` | none | Have |
| Border and outline system | widths/styles/colours lists | flat `borders.js` | no per-side borders, dividers vs boxed, per-kind radii, focus ring | **Closed**: `src/extractors/border-system.js` (crawler now records `borderSides`, `outline`) |
| Shadows | `shadow-parse.ts` | `shadows.js` | none | Have |
| Motion (durations, easings, keyframes, hover patterns) | `motion` in index.ts | `motion.js`, `animations.js`, runtime capture `motion-runtime.js`, choreography | none; designlang deeper (scroll timelines, springs) | Have |
| Components (buttons, badges, inputs, links) | `components.ts` | `components.js`, `component-anatomy.js`, `component-clusters.js`, `component-library.js` | button roles/sizes/hover were weak | **Closed**: `src/extractors/button-variants.js` |
| Hover / focus states | real interaction on a sample | only with `--deep-interact` / `--interactions` | cheap default probe | **Closed**: `src/extractors/state-probe.js` (default on, ~0.5s, `--no-states`) |
| Breakpoints | `breakpoints.ts` (px numbers from top-level media rules) | `breakpoints.js` min/max px only, top-level rules only | modern range syntax, em/rem, usage counts, strategy, nested `@media` | **Closed**: `src/extractors/responsive-tokens.js`; crawler walks `@layer`/`@supports`/nesting; `breakpoints.js` parses range syntax |
| Dark mode | `--dark-mode` second pass | `--dark` plus `@media (prefers-color-scheme)` merge (`dark-mode-pair.js`) | none; dark values now pair to semantic roles | Have (+ role pairing) |
| Logo | `logo.ts` (1000 lines: zones, scoring, safe zones, instances) | `logo.js` (CSS candidates, saves SVG/img, clearspace) | scoring is simpler | Partial; logo SVG fills now feed brand colour. Zone scoring left open |
| Favicons, manifest | `favicons`, `manifest` fields | raw hrefs only, never parsed | icon set, theme colours | **Closed**: `src/extractors/brand-assets.js` (+ manifest fetched, 4s cap) |
| Icon system | `lib/tech` icon sets with versions | `icon-system.js`, `icons.js` | version detection | Partial, open |
| Frameworks / tech detection | `lib/tech/*` rules, versions, coverage | `stack-fingerprint.js`, `stack-intel.js`, `component-library.js` | versions and coverage share | Partial, open |
| Brand voice | `voice.ts` ("coming soon" on site) | `voice.js`, `brand-essence.js` | none | Have |
| WCAG contrast | `--wcag` on DOM pairs | `accessibility.js`, `a11y-remediation.js` (suggests fixes) | none | Have |
| Multi-page crawl | `--crawl`, `--sitemap`, merger with `pageCount`/scope/coverage | `--pages`, `site` command (`multipage.js`, `site.js`, `site-synthesis.js`) | no sitemap discovery; sequential page extraction | **Closed**: `src/discovery.js` (same-origin, redirect re-checks, size/time caps, `requestGuard` hook), pooled extraction (3 at a time) |
| Cross-page consistency | agreement score, outlier pages | colour/type/space set overlap | no per-component-property agreement | **Closed**: `src/component-consistency.js`, attached as `componentConsistency` on `site` |
| Authenticated pages | `--cookie`, `--cookie-file`, `--basic-auth`, `--login`, storage state | `--cookie`, `--cookie-file`, `--header` | basic-auth, interactive `--login` | Open |

## 2. Robustness

| Trick | Dembrandt | designlang today | Plan / status |
|---|---|---|---|
| Wait for fonts | `document.fonts.ready` | `crawler.js` `fonts.ready` | Have |
| Network settle with cap | `waitForSettled` | `NETWORK_IDLE_MS` 5s cap | Have |
| SPA hydration wait | 8s + 4s dwell | networkidle + optional `--wait` | Have (faster) |
| Lazy content | full-page scroll always on | none by default | **Closed, opt-in**: `--lazy`. Measured: always-on scroll pushed duolingo.com past the 5000-element cap and flipped its primary, so it stays off by default |
| Cookie banners (iframe, shadow DOM) | `consent.ts` | only `--ignore-widgets` removal | **Closed**: `src/utils/consent.js` (selector pass, then affirmative-label pass inside consent containers, frames and open shadow roots, never off-origin links; `--no-consent`) |
| Shadow DOM elements | traverses | `collectElements` recurses open roots | Have |
| Computed vs authored styles | computed | computed plus authored `:root` vars and sheet text for cross-origin | Have |
| Bot walls | `--stealth`, headed fallback | none | Open (deliberately not copied: evasion) |
| Remote browser | CDP via env | `wsEndpoint` option | Have |

## 3. Output formats

| Format | Dembrandt | designlang | Status |
|---|---|---|---|
| W3C DTCG | `--dtcg` plus a validator (`dtcg/validate.ts`) | `formatters/dtcg-tokens.js` | Partial: no standalone validator command (open) |
| DESIGN.md | `--design-md` | `formatters/design-md.js` (8 sections, YAML front matter) | **Closed/extended**: primary evidence, semantic role table, brand assets, breakpoints, border + focus ring, button variants and hover |
| Tailwind | v4 `@theme` | `tailwind.js`, `tailwind-v4.js` | Have |
| shadcn theme | `--shadcn` | `formatters/theme.js` | Have |
| HTML report / PDF brand guide | yes | `preview.js`, `brand-book.js`, `pdf.js` | Have |
| Platform emitters (iOS, Android, Flutter, Figma, Vue, Svelte, WP, Storybook, Open Props, motion libs) | none | many | designlang ahead |
| Colour notation flag | `--color-format` hex/rgb/oklch/lch | `utils/color-gamut.js` | Partial, open |

## 4. CLI, MCP, CI, hosted

| Area | Dembrandt | designlang | Status |
|---|---|---|---|
| Drift gate | `--compare`, exit 1, `--approve`, annotations | `drift.js`, `ci.js`, `github-action/`, `diff.js` | Have (snapshot engine owned elsewhere) |
| Token conformance (`--tokens`) | rendered values vs a DTCG file | `lint.js`, `verify/`, `fidelity/` | Partial: no off-token gate flag (open) |
| MCP | ~21 tools incl. async jobs, DTCG validate, robots check | `src/mcp/` | Have; robots/job-control open |
| Robots.txt check | `robots.ts` | none | Open |
| Hosted app (history, baselines, Slack, PR checks) | dembrandt.com/app, `--key` | `studio.js` local; Cloud in progress on `website/` | Out of scope here |
| Agency recipes (64) and skills (45) | site | `skills/`, `commands/`, plugins | Partial |
| Speed (bench, 8 sites, median) | about 30s | about 8-10s | designlang ahead |

## 5. What this branch ships

New modules, each with `node:test` tests: `brand-assets`, `semantic-vars`,
`responsive-tokens`, `border-system`, `state-probe`, `button-variants`,
`utils/consent`, `discovery`, `component-consistency`; plus colour evidence and
confidence in `colors.js`, nested `@media` walking in `crawler.js`, richer
DESIGN.md. Everything is additive in the JSON (`brandAssets`, `semanticVars`,
`responsiveTokens`, `borderSystem`, `controlStates`, `buttonVariants`,
`componentConsistency`).

## 6. Still open

Robots.txt enforcement, basic-auth and interactive login, DTCG validator command,
colour-notation flag, off-token CI gate, framework/icon version detection,
logo zone scoring and logo instances, per-paint colour occurrences, MCP job
control. `paypal.com` (#002991) and `duolingo.com` colour truth depend on page
variants and remain the weakest benchmark rows.
