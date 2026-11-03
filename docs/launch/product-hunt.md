# Product Hunt listing (draft)

## Name

designlang

## Tagline (60 characters max)

Make your AI build UI in any site's real design system

(55 characters. Alternatives: "Read any website's design system. Make your AI use it." at 54; "Design tokens from any URL, served to Cursor and Claude" at 55.)

## Short description (260 characters max)

AI writes most UI now, and it all looks the same. designlang reads any live site's design system (colours, type, spacing, motion, components) and turns it into tokens, a Tailwind or shadcn theme and an MCP server, so Cursor and Claude build on-brand.

(252 characters.)

## Links

- Website: https://designlang.app
- GitHub: https://github.com/Manavarya09/design-extract
- npm: https://www.npmjs.com/package/designlang

## Topics

Developer Tools, Design Tools, Open Source, Artificial Intelligence, GitHub

## Pricing

Free (open-source CLI). Paid plans from $9/month.

## Full description

Ask Cursor or Claude for a pricing page and you get the same rounded cards, the same indigo button and the same Inter at 16px that everyone else gets. The model has no idea what your brand looks like.

designlang fixes the input. Point it at a URL and a headless browser reads the design system off the rendered page:

- colours with their roles and usage counts, type scale, spacing, radii, shadows, breakpoints
- motion: durations, easing families, keyframes
- components: buttons, inputs, cards and their variants
- WCAG contrast pairs, with the nearest passing colour for each failure

It writes that out as W3C DTCG tokens, a Tailwind config, a shadcn/ui theme, CSS variables, Figma variables and a design-language markdown file written for LLMs. `designlang mcp` serves it to any MCP client, so your editor can look up the real tokens instead of guessing.

The CLI is free and MIT licensed: `npx designlang stripe.com`. No account.

designlang Cloud adds three paid jobs on top:

- Retheme: re-theme your repo in any site's design, delivered as a pull request.
- Brand Guard: brand rules served to Cursor and Claude over MCP, checks on every PR, and drift alerts.
- Intel: a design-intelligence brief on a competitor's site.

Plans are $9 (Pro), $29 (Team) and $79 (Agency) a month.

## Maker comment

Hi Product Hunt, I'm Manav, and I build designlang.

It started as a way to stop copying hex codes out of DevTools. Then most of the UI I shipped started coming out of Cursor and Claude, and the problem changed. The code was fine. The design was generic: every model reaches for the same defaults, so every AI-built screen looks like every other one.

The fix turned out to be giving the model real data. designlang opens the site in Chromium, walks the rendered DOM and reads what the browser computed: which colours are used where and how often, the real type scale, the spacing steps, the easing curves. Then it writes the result in the formats your stack already understands (DTCG, Tailwind, shadcn, CSS variables, Figma) and runs an MCP server so the agent can query it while it writes code.

A few things I'd like feedback on:

1. The gallery at designlang.app/gallery has 37 extracted systems (Stripe, Linear, Vercel, Notion and others). Tell me where the extraction is wrong. That is the most useful bug report I can get.
2. `designlang check src/` lints your code for hard-coded colours, spacing and fonts that aren't in the system and suggests the nearest token. Is that the right default strictness?
3. Retheme, Brand Guard and Intel are the paid parts. If one of them is the thing you'd pay for, or none of them are, I'd like to hear why.

The CLI stays free and open source. Thanks for looking.

## Gallery shot list (1270 x 760 each, PNG)

Use the site's own look: grey page, navy ink, purple and lime panels. No device mockups with fake browser chrome, no stock photos, no invented metrics on screen.

1. Hero. Left: the line "Make your AI build in your real design system". Right: a terminal running `npx designlang stripe.com` with the real file list it writes.
2. Before and after. The same prompt ("build a pricing section") in Cursor, once with no context and once with designlang's MCP connected to linear.app's system. Two real screenshots side by side, labelled.
3. Extraction view. The /watch page mid-read on a real site: live browser on the left, palette and type scale assembling on the right.
4. Gallery. The /gallery grid with real brand palettes visible.
5. A design-system page for one brand (for example /design-system/stripe): palette with roles, type scale, spacing, download buttons for DTCG, Tailwind and CSS.
6. MCP in the editor. Claude Code or Cursor calling `search_tokens` or `find_nearest_color` and getting back real values.
7. Brand Guard on a PR. A GitHub check annotation from `designlang check --format github` pointing at a hard-coded hex with the suggested token.
8. Pricing. Free CLI, Pro $9, Team $29, Agency $79, as shown on /pricing.

Optional thumbnail (240 x 240): the dl mark on lime.

## Launch-day checklist

- Post at 00:01 Pacific, Tuesday to Thursday.
- Have the first comment (above) ready to paste.
- Do not ask anyone to upvote. Product Hunt penalises it. Share the link and ask for feedback instead.
- Answer every comment in the first six hours.
