import { publicBlocks, publicFaq, isPublicText } from './public-filter.js';
// How-to guides for high-intent searches, rendered by app/guides/[slug]/page.js.
// Blocks use the same tuples as lib/marketing/docs.js. Every command here is a
// real designlang CLI command, and every output block was captured by running
// designlang 13.3.2 on 3 November 2026 (stripe.com, linear.app), then trimmed.

const RUN = 'Captured with designlang 13.3.2 on 3 November 2026.';

const ALL_GUIDES = [
  {
    slug: 'extract-design-tokens-from-website',
    title: 'How to extract design tokens from any website',
    metaTitle: 'Extract design tokens from any website (free CLI)',
    description: 'Turn any live URL into W3C DTCG design tokens, CSS variables and a Tailwind config with one free command. Real output from stripe.com included.',
    keyword: 'extract design tokens from website',
    updated: '2026-11-03',
    definition: 'To extract design tokens from a website, run `npx designlang <url>`: it loads the page in a headless browser, reads the computed styles of every element, and writes the colours, type, spacing, radii, shadows and motion as W3C DTCG tokens plus CSS, Tailwind and Figma files.',
    totalTime: 'PT2M',
    steps: [
      { name: 'Install Node.js 20 or later', text: 'designlang runs on Node.js 20+. No account or API key is needed.' },
      { name: 'Run the extractor on a URL', text: 'Run npx designlang stripe.com. The first run downloads a Chromium build; add --system-chrome to use the Chrome you already have.' },
      { name: 'Open the tokens file', text: 'Open design-extract-output/stripe-com-design-tokens.json. It holds primitive tokens (raw values) and semantic tokens (roles that point at primitives).' },
      { name: 'Pick the format you need', text: 'Use the CSS variables, Tailwind config, Figma variables or shadcn theme written next to the tokens file, or add --platforms all for iOS, Android, Flutter and WordPress.' },
      { name: 'Hand the tokens to your AI editor', text: 'Add --emit-agent-rules to write Cursor and Claude Code rules, or run designlang mcp so the editor can query the tokens directly.' },
    ],
    blocks: [
      ['p', 'Design tokens are the named values a design system is built from: colours, font families, a type scale, spacing steps, corner radii, shadows and motion timings. Most teams want them for one of three reasons. They are rebuilding a site and need the real values, they are building something that has to match an existing brand, or they want an AI coding tool to stop inventing colours. In 2026 the third reason is the common one: AI writes most new UI, and without the real tokens it writes generic UI.'],
      ['p', 'You can copy values out of DevTools one element at a time, but a real site has thousands of elements and hundreds of CSS variables. designlang does the reading for you. It opens the page in a headless browser, walks the rendered DOM, reads what the browser actually computed, clusters the values and names them.'],
      ['h2', 'Run it'],
      ['p', 'You need Node.js 20 or later. The CLI is free and MIT licensed, with no signup.'],
      ['code', 'npx designlang stripe.com'],
      ['p', `Here is the end of a real run against stripe.com. ${RUN}`],
      ['code', `  Saved to ./design-extract-output

  Summary:
  Colors: 31 unique colors
  Fonts: sohne-var
  Spacing: 13 values (base: 2px)
  Shadows: 4 unique shadows
  Radii: 5 unique values
  Components: 11 patterns detected
  CSS Vars: 724 custom properties
  Layout: 57 grids, 376 flex containers
  Design Score: 87/100 (B) — 3 issues
  Z-Index: 6 layers
  Icons: 127 SVG icons (filled)
  A11y: 75% WCAG score (3 failing pairs)
  Completed in 9.2s`],
  ['p', 'The run writes about 35 files. The ones you will reach for first:'],
      ['table', ['File', 'What it is'], [
        ['`stripe-com-design-tokens.json`', 'W3C DTCG tokens with primitive and semantic tiers.'],
        ['`stripe-com-variables.css`', 'Every value as a CSS custom property.'],
        ['`stripe-com-tailwind.config.js`', 'A Tailwind v3 theme. `stripe-com-tailwind-v4.css` is the v4 `@theme` version.'],
        ['`stripe-com-figma-variables.json`', 'Import into Figma as variables.'],
        ['`stripe-com-DESIGN.md`', 'A single-file summary written for AI agents, with YAML front matter.'],
        ['`stripe-com-design-language.md`', 'The long report: palette with usage counts, type scale, spacing, components, accessibility and a quality score.'],
      ]],
      ['h2', 'What the tokens look like'],
      ['p', 'The tokens file follows the W3C Design Tokens Community Group format. Primitive tokens hold raw values. Semantic tokens give them a job and point back at the primitive with a reference, so changing the primitive updates every role that uses it. A trimmed slice of the stripe.com file:'],
      ['code', `{
  "$metadata": {
    "generator": "designlang",
    "spec": "https://design-tokens.github.io/community-group/format/",
    "source": "https://stripe.com",
    "generatedAt": "2026-11-03T18:52:36.797Z"
  },
  "primitive": {
    "color": {
      "brand": {
        "primary":   { "$value": "#533afd", "$type": "color" },
        "secondary": { "$value": "#061b31", "$type": "color" }
      },
      "background": {
        "bg0": { "$value": "#ffffff", "$type": "color" },
        "bg1": { "$value": "#e5edf5", "$type": "color" }
      }
    }
  },
  "semantic": {
    "color": {
      "action": {
        "primary":   { "$value": "{primitive.color.brand.primary}", "$type": "color" },
        "onPrimary": { "$value": "#ffffff", "$type": "color" },
        "accent":    { "$value": "#00d66f", "$type": "color" }
      },
      "surface": {
        "page":   { "$value": "#ffffff", "$type": "color" },
        "raised": { "$value": "#e5edf5", "$type": "color" }
      }
    },
    "typography": {
      "heading": {
        "$value": { "fontFamily": "sohne-var", "fontSize": "48px", "fontWeight": "300", "lineHeight": "55.2px" },
        "$type": "typography"
      }
    }
  }
}`],
      ['p', 'Because it is standard DTCG, the file works with Style Dictionary, Tokens Studio and other tools that read the format.'],
      ['h2', 'Flags that change what you get'],
      ['table', ['Flag', 'Effect'], [
        ['`--dark`', 'Also reads the dark mode and pairs light and dark values.'],
        ['`--pages 5`', 'Reads five more canonical pages (pricing, docs, blog, about, product) and merges them.'],
        ['`--depth 3`', 'Crawls three internal links as well as the homepage.'],
        ['`--palette 12`', 'Compresses the palette to 12 perceptually distinct colours.'],
        ['`--platforms all`', 'Adds iOS SwiftUI, Android Compose, Flutter and WordPress output.'],
        ['`--interactions`', 'Records hover, focus and active states.'],
        ['`--selector ".pricing-card"`', 'Reads only elements that match a selector.'],
        ['`--cookie name=value`', 'Reads pages behind a login.'],
        ['`--json`', 'Prints the raw result to stdout for scripts and CI.'],
      ]],
      ['p', 'The full list is in the [CLI reference](/docs/cli-reference).'],
      ['h2', 'Read a whole site, not one page'],
      ['p', 'A homepage is not the whole system. Marketing pages often use a different scale from the app. `designlang site <url>` crawls the site and merges every page into one canonical system, so a colour that only appears on the pricing page is still captured.'],
      ['code', 'npx designlang site stripe.com'],
      ['h2', 'Sanity-check the result'],
      ['ul', [
        'Compare `primitive.color.brand.primary` with what you see on the page. On stripe.com it is `#533afd`, the purple of the main buttons.',
        'Open `stripe-com-preview.html` in a browser. It renders the palette, type scale and components from the tokens, so a wrong value is easy to spot.',
        'Check the accessibility section of the design-language report. stripe.com had 3 failing contrast pairs, including white text on `#e3ecf7` at 1.19:1.',
        'If a cookie banner or chat widget leaked into the palette, rerun with `--ignore-widgets`.',
      ]],
      ['h2', 'Give the tokens to your AI'],
      ['p', 'Tokens in a folder do not change what your AI editor writes. Add `--emit-agent-rules` to write `.cursor/rules/designlang.mdc`, a Claude Code skill and an `agents.md`, or connect the MCP server so the editor can look tokens up while it writes code. The [MCP guide](/guides/cursor-claude-design-system-mcp) covers both.'],
      ['callout', 'The CLI is free and unlimited. designlang Cloud adds saved projects, history, monitoring and a hosted API on top of the same engine, from $9 a month on [Pro](/pricing).', 'note'],
    ],
    faq: [
      ['Is it legal to extract design tokens from someone else’s website?', 'designlang reads the same computed styles any browser shows in DevTools. Colours and spacing values are not usually protected, but logos, brand names and copy are. Use another brand’s tokens to study or prototype, and ship your own brand.'],
      ['Does it work on single-page apps?', 'Yes. It reads the rendered DOM after scripts run. For content that loads on scroll, add `--lazy`; for slow pages add `--wait 2000`.'],
      ['Which token format should I use?', 'Use the DTCG JSON as the source of truth and generate the rest from it. Use the CSS variables or Tailwind file if you only need one target.'],
    ],
    related: [
      { label: 'Stripe design system', href: '/design-system/stripe' },
      { label: 'Convert a website to a Tailwind theme', href: '/guides/website-to-tailwind-theme' },
      { label: 'Make Cursor and Claude follow your design system', href: '/guides/cursor-claude-design-system-mcp' },
      { label: 'Getting started', href: '/docs/getting-started' },
      { label: 'CLI reference', href: '/docs/cli-reference' },
    ],
  },

  {
    slug: 'cursor-claude-design-system-mcp',
    title: 'How to make Cursor and Claude Code follow your design system with MCP',
    metaTitle: 'Make Cursor and Claude follow your design system (MCP)',
    description: 'Stop AI editors inventing colours. Connect Cursor or Claude Code to your real design tokens over MCP, add rules files, and lint the result in CI.',
    keyword: 'cursor claude design system mcp',
    updated: '2026-11-03',
    definition: 'To make Cursor or Claude Code follow a design system, give the editor the real tokens as context it can query: extract them with `npx designlang <url>`, register `npx designlang mcp` as an MCP server, and run `designlang check` on the code it writes.',
    totalTime: 'PT5M',
    steps: [
      { name: 'Extract the design system', text: 'Run npx designlang yoursite.com --emit-agent-rules in your project. This writes the tokens and rules files for Cursor and Claude Code.' },
      { name: 'Register the MCP server', text: 'For Claude Code run claude mcp add designlang -- npx designlang mcp. For Cursor add a stdio server that runs npx designlang mcp to .cursor/mcp.json.' },
      { name: 'Ask the editor to use the tools', text: 'Prompt with the job and tell it to look up tokens with the designlang tools instead of writing raw hex values.' },
      { name: 'Lint what it wrote', text: 'Run npx designlang check src --tokens design-extract-output/yoursite-com-design-tokens.json to catch off-palette colours, off-scale spacing and wrong fonts.' },
    ],
    blocks: [
      ['p', 'Ask an AI editor for a pricing card and you get a pricing card: a blue button, 16px padding, Inter, a 0.5rem radius. It works and it is not your brand. The model has never seen your tokens, so it falls back to the average of its training data. That is why AI-built UI looks the same everywhere.'],
      ['p', 'The fix is context. The editor needs your real colours, type and spacing in a form it can look up while it writes, plus a check afterwards that catches what it got wrong. designlang gives you three layers: rules files, an MCP server and a linter.'],
      ['h2', '1. Extract the system and write rules files'],
      ['p', 'Run this in your project root, pointing at the site whose design you want the editor to follow (your own production site, usually):'],
      ['code', 'npx designlang stripe.com --emit-agent-rules'],
      ['p', 'Alongside the tokens, `--emit-agent-rules` writes `.cursor/rules/designlang.mdc`, `.claude/skills/designlang/SKILL.md`, a `CLAUDE.md.fragment` and an `agents.md`. Cursor loads the `.mdc` file on every request. The start of the real file for stripe.com:'],
      ['code', `---
description: Design system extracted from https://stripe.com — use these tokens, do not invent new ones.
globs: **/*.{ts,tsx,jsx,js,css,scss,html,vue,svelte,swift,kt,dart,php}
alwaysApply: true
---

# Design system reference
Source: https://stripe.com

## Semantic tokens (use these)
- color.action.primary: #533afd
- color.surface.default: #ffffff
- color.text.body: #061b31
- radius.control: 1px
- typography.body.fontFamily: sohne-var

## How to use
- Prefer \`semantic.*\` tokens over \`primitive.*\`.
- Never invent new tokens or hex values; reuse the ones above.
- When a value is missing, pick the closest existing semantic token and flag the gap.`],
      ['p', 'Paste `CLAUDE.md.fragment` into your `CLAUDE.md` for Claude Code. Rules files are cheap and always on, but they only hold a summary. For the full system, use MCP.'],
      ['h2', '2. Connect the MCP server'],
      ['p', 'The Model Context Protocol lets an editor call tools on a local server. `designlang mcp` serves your latest extraction over stdio. It reads `./design-extract-output`, or the folder you pass with `--output-dir`.'],
      ['h3', 'Claude Code'],
      ['code', 'claude mcp add designlang -- npx designlang mcp'],
      ['h3', 'Cursor'],
      ['p', 'Add the server to `.cursor/mcp.json` in the project:'],
      ['code', `{
  "mcpServers": {
    "designlang": {
      "command": "npx",
      "args": ["designlang", "mcp", "--output-dir", "./design-extract-output"]
    }
  }
}`],
      ['p', 'Any other MCP client works the same way: a stdio entry that runs `npx designlang mcp`.'],
      ['h3', 'What the editor can call'],
      ['table', ['Tool or resource', 'Use'], [
        ['`search_tokens`', 'Find tokens by name or value.'],
        ['`find_nearest_color`', 'The closest palette colour to a hex the model was about to use.'],
        ['`get_component`', 'The extracted styles for a component cluster, such as the primary button.'],
        ['`get_region`', 'A page region (nav, hero, pricing, footer) and its styles.'],
        ['`list_failing_contrast_pairs`', 'Colour pairs that fail WCAG, so the model avoids them.'],
        ['`designlang://tokens/semantic`', 'The semantic tokens as a resource.'],
        ['`designlang://components`', 'Every component cluster with its variants.'],
      ]],
      ['p', 'The server also has `extract_design`, so the editor can read a new URL itself and then query it with `get_tokens`, `get_colors` and `get_typography`.'],
      ['h2', '3. Prompt for it'],
      ['p', 'Editors do not always reach for a tool unprompted. Say so in the request:'],
      ['code', 'Build a pricing card for the Team plan. Use the designlang MCP tools for every colour,\nspacing value, radius and font. Do not write a hex value that is not in the tokens.'],
      ['h2', '4. Check what it wrote'],
      ['p', 'Trust, then verify. `designlang check` lints source files against the tokens and suggests the nearest token for each miss. Here is a real run on a small React button written the way models usually write it, checked against the stripe.com tokens:'],
      ['code', `$ npx designlang check src --tokens design-extract-output/stripe-com-design-tokens.json

src/Button.tsx
     3:35  info   #5340ff is the value of primitive.color.brand.primary. Use the token.  color/hardcoded-token
     3:73  warn   13px is not on the spacing scale. Nearest is 1px (1px).  spacing/off-scale
     3:78  warn   22px is not on the spacing scale. Nearest is 28px (28px).  spacing/off-scale
     3:99  warn   6 is not on the radius scale. Nearest is 4px (4px).  radius/off-scale
     3:115 error  "Inter" is not a font in this system. Nearest is "sohne-var".  font-family/off-system

1 errors, 3 warnings, 1 info in 1 file(s). 33% on-brand. 2 fixable.`],
      ['p', `${RUN} The colour was a near miss of the brand primary, close enough to count as the token. The font was simply wrong. Add \`--fix\` to write the safe fixes, \`--diff\` to see them first, and \`--format github\` in CI so each finding shows up as an annotation on the pull request.`],
      ['h2', 'Keep the rules current'],
      ['p', 'A rules file goes stale the day the brand changes. Rerun the extraction when it does, or put `designlang drift` in CI so you notice. If several people or repos share one brand, serve it from one place instead of copying files around.'],
      ['callout', 'Brand Guard is the hosted version: one set of MCP brand rules for every Cursor and Claude seat, a Brand Check on each pull request, and drift alerts when the live site moves. See [Brand Guard](/guard).', 'note'],
    ],
    faq: [
      ['Do I need MCP if I already have a rules file?', 'Not for small systems. A rules file holds a summary; MCP lets the editor look up any token, component or contrast pair on demand, which matters once the system has more than a handful of values.'],
      ['Does the MCP server send my code anywhere?', 'No. The local server runs on your machine over stdio and reads files from your extraction folder. Nothing is uploaded.'],
      ['Does this work with Windsurf or other editors?', 'Any editor that supports stdio MCP servers can run `npx designlang mcp`. The `agents.md` file covers agents that read that convention.'],
    ],
    related: [
      { label: 'Brand Guard for teams', href: '/guard' },
      { label: 'MCP setup docs', href: '/docs/mcp' },
      { label: 'Run a design system audit', href: '/guides/design-system-audit' },
      { label: 'Extract design tokens from any website', href: '/guides/extract-design-tokens-from-website' },
      { label: 'Linear design system', href: '/design-system/linear' },
    ],
  },

  {
    slug: 'website-to-tailwind-theme',
    title: 'How to convert a website into a Tailwind theme',
    metaTitle: 'Convert any website to a Tailwind theme (v3 and v4)',
    description: 'Generate a Tailwind v3 config or a Tailwind v4 @theme block from any live site’s real colours, type scale, spacing and radii, with real stripe.com output.',
    keyword: 'website to tailwind theme',
    updated: '2026-11-03',
    definition: 'To convert a website into a Tailwind theme, run `npx designlang <url>`; it writes a Tailwind v3 `tailwind.config.js` and a Tailwind v4 `@theme` CSS file built from the colours, fonts, type scale, spacing, radii and shadows the site actually renders.',
    totalTime: 'PT3M',
    steps: [
      { name: 'Extract the site', text: 'Run npx designlang stripe.com. Both Tailwind files are written to design-extract-output.' },
      { name: 'Pick your Tailwind version', text: 'Use stripe-com-tailwind.config.js for Tailwind v3, or stripe-com-tailwind-v4.css for Tailwind v4.' },
      { name: 'Add the theme to your project', text: 'For v3, spread the exported theme into your tailwind.config.js. For v4, import the @theme file in your main CSS instead of importing tailwindcss directly.' },
      { name: 'Use the generated classes', text: 'Write bg-primary, text-secondary, rounded-md and the extracted spacing steps instead of arbitrary values.' },
      { name: 'Lint for leftovers', text: 'Run npx designlang check src to find hardcoded values that should use the theme.' },
    ],
    blocks: [
      ['p', 'Tailwind is only as on-brand as its theme. The defaults are good, and that is the problem: every project and every AI-generated component that uses `bg-blue-600` and `rounded-lg` looks the same. To build in a specific brand, the theme has to hold that brand’s values.'],
      ['p', 'designlang reads a live site and writes the theme for you, in both Tailwind formats. It does not guess from a screenshot. It reads computed styles from the rendered page, so the values are the ones the browser actually paints.'],
      ['h2', 'Generate the theme'],
      ['code', 'npx designlang stripe.com'],
      ['p', 'Two files in `design-extract-output` matter here:'],
      ['ul', [
        '`stripe-com-tailwind.config.js` for Tailwind v3 (a JavaScript config).',
        '`stripe-com-tailwind-v4.css` for Tailwind v4 (a CSS-first `@theme` block).',
      ]],
      ['h2', 'Tailwind v3: the config'],
      ['p', `A trimmed slice of the real stripe.com config. ${RUN}`],
      ['code', `/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      colors: {
        primary: {
          '50': 'hsl(248, 98%, 97%)',
          '100': 'hsl(248, 98%, 94%)',
          '500': 'hsl(248, 98%, 50%)',
          '900': 'hsl(248, 98%, 16%)',
          DEFAULT: '#533afd'
        },
        secondary: { /* 50–950 */ DEFAULT: '#061b31' },
        accent: { /* 50–950 */ DEFAULT: '#00d66f' },
        background: '#ffffff',
        foreground: '#061b31'
      },
      fontFamily: { sans: ['sohne-var', 'sans-serif'] },
      spacing: {
        '14': '28px', '16': '32px', '20': '40px', '24': '48px',
        '30': '60px', '32': '64px', '40': '80px', '48': '96px'
      },
      borderRadius: { xs: '1px', sm: '4px', md: '8px', lg: '16px', full: '100px' }
    }
  }
}`],
      ['p', 'The `DEFAULT` of each colour is the exact extracted value. The 50 to 950 steps are a ramp generated around it, so you have tints and shades for hover states and backgrounds. Treat the ramp as a starting point: those steps are derived, not read from the site.'],
      ['p', 'To use it, import the file and merge it into your own config:'],
      ['code', `// tailwind.config.js
import brand from './design-extract-output/stripe-com-tailwind.config.js';

export default {
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
  theme: brand.theme,
};`],
      ['h2', 'Tailwind v4: the @theme block'],
      ['p', 'Tailwind v4 moved configuration into CSS. The v4 file is a ready `@theme` block that already imports Tailwind:'],
      ['code', `/* Tailwind v4 @theme — generated by designlang
   site: Stripe | Financial Infrastructure to Grow Your Revenue */

@import "tailwindcss";

@theme {
  --color-primary-50: hsl(248 98% 97%);
  --color-primary-500: hsl(248 98% 50%);
  --color-primary: #533afd;
  --color-secondary: #061b31;
  --color-accent: #00d66f;
  /* fonts, spacing, radii and shadows follow */
}`],
      ['p', 'Copy it into your project and import it from your main stylesheet in place of the plain `@import "tailwindcss";` line, so the import is not duplicated.'],
      ['h2', 'What maps to what'],
      ['table', ['Tailwind key', 'Comes from'], [
        ['`colors.primary`, `secondary`, `accent`', 'The brand colours, ranked by where and how often they appear on buttons, links and highlights.'],
        ['`colors.background`, `foreground`', 'The page surface and body text colour.'],
        ['`fontFamily.sans`', 'The font families in use, most-used first.'],
        ['`fontSize`', 'Every size in the type scale, with its line height.'],
        ['`spacing`', 'Spacing values clustered from margins, padding and gaps.'],
        ['`borderRadius`', 'Distinct corner radii, labelled from xs to full.'],
        ['`boxShadow`', 'The distinct shadows, smallest to largest.'],
      ]],
      ['h2', 'Clean up before you commit'],
      ['ul', [
        'Spacing on marketing sites is often irregular. stripe.com produced steps such as `340px` and `366px` that are layout widths, not spacing. Delete steps you will not use.',
        'If the palette is noisy, rerun with `--palette 10` to merge near-duplicates into ten distinct colours.',
        'Fonts are named as the site loads them (`sohne-var` here). You need a licence and the font files to use a commercial typeface. Swap in a fallback if you do not have one.',
        'For dark mode, add `--dark`. The dark values are written next to the light ones.',
        'For a responsive config with per-breakpoint values, add `--responsive-deep`.',
      ]],
      ['h2', 'Before and after'],
      ['p', 'This is what the theme changes in practice. A card written against Tailwind defaults, the way an AI editor usually writes it:'],
      ['code', `<div class="rounded-lg bg-white p-6 shadow">
  <h3 class="text-lg font-semibold text-gray-900">Team</h3>
  <button class="mt-4 rounded-md bg-blue-600 px-4 py-2 text-white">Start trial</button>
</div>`],
      ['p', 'The same card on the extracted theme. The class names barely change; the values behind them now come from the site:'],
      ['code', `<div class="rounded-lg bg-background p-16 shadow-md">
  <h3 class="font-sans text-foreground">Team</h3>
  <button class="mt-14 rounded-md bg-primary px-20 py-14 text-white hover:bg-primary-600">Start trial</button>
</div>`],
      ['p', 'Note that the spacing keys are the extracted ones (`p-16` is 32px here, not Tailwind’s default 64px), because the theme replaces the default scale. If you would rather keep Tailwind’s spacing and only add the brand values, put the generated `spacing` block under `theme.extend` and rename the keys so they do not collide.'],
      ['h2', 'Make the theme stick'],
      ['p', 'A theme only helps if code uses it. Run `npx designlang check src --tokens design-extract-output/stripe-com-design-tokens.json` to find hardcoded hex values, off-scale spacing and wrong fonts, with the nearest token for each. If an AI editor writes most of your UI, connect it to the tokens with the [MCP guide](/guides/cursor-claude-design-system-mcp) so it uses the theme from the first line.'],
      ['callout', 'Want the whole repo moved onto a new theme, not just a config file? Re-theme reads a site and opens a pull request that applies its design to your codebase. See [Re-theme](/retheme).', 'note'],
    ],
    faq: [
      ['Does it work with Tailwind v4?', 'Yes. Every run writes both a v3 `tailwind.config.js` and a v4 `@theme` CSS file.'],
      ['Will the classes match the original site’s class names?', 'No. designlang reads computed values, not class names, and writes them into a standard Tailwind theme. You get `bg-primary`, not the site’s internal utility names.'],
      ['Can I use it on my own staging site?', 'Yes. Pass any URL, including localhost. Add `--insecure` for self-signed certificates and `--cookie` for pages behind a login.'],
    ],
    related: [
      { label: 'shadcn theme from any website', href: '/guides/shadcn-theme-from-website' },
      { label: 'Re-theme your repo', href: '/retheme' },
      { label: 'Vercel design system', href: '/design-system/vercel' },
      { label: 'Stripe design system', href: '/design-system/stripe' },
      { label: 'CLI reference', href: '/docs/cli-reference' },
    ],
  },

  {
    slug: 'shadcn-theme-from-website',
    title: 'How to make a shadcn/ui theme from any website',
    metaTitle: 'Generate a shadcn/ui theme from any website',
    description: 'Create shadcn/ui CSS variables from a live site’s brand colours and radius in one command, then apply them to every component. Real stripe.com theme shown.',
    keyword: 'shadcn theme from website',
    updated: '2026-11-03',
    definition: 'To make a shadcn/ui theme from a website, run `npx designlang <url> --framework shadcn`; it maps the site’s extracted background, foreground, primary, secondary, accent, muted and border colours and its radius onto shadcn’s CSS variables, ready to paste into globals.css.',
    totalTime: 'PT3M',
    steps: [
      { name: 'Extract the site with the shadcn emitter', text: 'Run npx designlang stripe.com --framework shadcn.' },
      { name: 'Open the theme file', text: 'Open design-extract-output/stripe-com-shadcn-theme.css. It holds a :root block of shadcn variables.' },
      { name: 'Paste it into globals.css', text: 'Replace the :root variables in your shadcn globals.css with the generated ones.' },
      { name: 'Check contrast and dark mode', text: 'Check the foreground pairs for WCAG contrast and rerun with --dark if the site has a dark theme.' },
    ],
    blocks: [
      ['p', 'shadcn/ui is the default component kit for a lot of AI-generated UI. v0, Cursor and Claude all reach for it, which is why so many new apps share the same neutral look. The components are fine. The theme is the part that makes them yours, and a shadcn theme is just a handful of CSS variables.'],
      ['p', 'designlang fills those variables from a real site. It reads the brand colours, the page surface, body text, muted surfaces, borders and the common corner radius, and writes them in shadcn’s format.'],
      ['h2', 'Generate it'],
      ['code', 'npx designlang stripe.com --framework shadcn'],
      ['p', `This is the complete theme file it wrote for stripe.com. ${RUN}`],
      ['code', `/* shadcn/ui Theme — extracted from https://stripe.com */
/* Paste into your globals.css */

@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 211 78% 11%;
    --primary: 248 98% 61%;
    --primary-foreground: 0 0% 100%;
    --secondary: 211 78% 11%;
    --secondary-foreground: 0 0% 100%;
    --accent: 151 100% 42%;
    --accent-foreground: 0 0% 100%;
    --muted: 215 86% 97%;
    --muted-foreground: 0 0% 0%;
    --border: 218 18% 57%;
    --radius: 8px;
  }
}`],
      ['p', 'Each value is an HSL channel triplet: `248 98% 61%` is `#533afd`, Stripe’s purple, and `211 78% 11%` is the deep navy `#061b31` used for body text.'],
      ['h2', 'Apply it'],
      ['p', 'Open the `globals.css` that shadcn created and replace the variables inside `:root` with the generated ones. Every component that reads `--primary`, `--border` or `--radius` now uses the new values. Buttons, inputs, cards, dialogs and badges all change at once, because shadcn components never hardcode colours.'],
      ['h3', 'If your project uses Tailwind v4'],
      ['p', 'Newer shadcn projects on Tailwind v4 store full colour values (often `oklch(...)`) instead of bare channels, and read them with `var(--primary)`. Wrap each generated triplet in `hsl()` when you paste it:'],
      ['code', `:root {
  --primary: hsl(248 98% 61%);
  --primary-foreground: hsl(0 0% 100%);
  --radius: 8px;
}`],
      ['h2', 'How the colours are chosen'],
      ['table', ['shadcn variable', 'Extracted from'], [
        ['`--background`', 'The largest page surface.'],
        ['`--foreground`', 'The body text colour.'],
        ['`--primary`', 'The brand primary: the colour of main buttons and links.'],
        ['`--secondary`', 'The second brand colour.'],
        ['`--accent`', 'The highlight colour, if the site has one (`#00d66f` on stripe.com).'],
        ['`--muted`', 'A raised or tinted surface.'],
        ['`--border`', 'The most common border colour.'],
        ['`--radius`', 'The common control radius.'],
      ]],
      ['h2', 'Things to check'],
      ['ul', [
        'Foreground pairs. The emitter picks a readable foreground for each colour, but always check. The `--accent-foreground` above is white on a bright green, which is low contrast; the tokens file pairs the same accent with navy (`onAccent: #061b31`), which reads better. Swap it if you use the accent for text.',
        'Variables the emitter does not write, such as `--card`, `--popover`, `--ring`, `--input`, `--destructive` and the chart colours, keep their shadcn defaults. Set `--ring` to the primary and `--input` to the border for a closer match.',
        'Dark mode. Rerun with `--dark` to read the site’s dark theme, then put those values in your `.dark` block.',
        'Fonts. shadcn does not set a font. Use the family from `stripe-com-DESIGN.md` or the Tailwind file.',
      ]],
      ['h2', 'Going further than colours'],
      ['p', 'A shadcn theme covers colour and radius. A brand also has a type scale, spacing rhythm, shadows and motion. For those, use the Tailwind output from the same run (see [converting a website to a Tailwind theme](/guides/website-to-tailwind-theme)) and the motion presets in `stripe-com-motion.css`.'],
      ['p', 'Other frameworks get the same treatment: `--framework react`, `--framework vue` and `--framework svelte` write theme objects for those stacks.'],
      ['h2', 'A button before and after'],
      ['p', 'Nothing in the component changes. This is the stock shadcn button markup, which reads the variables through Tailwind classes:'],
      ['code', `<Button>Start trial</Button>
// renders roughly as:
<button class="bg-primary text-primary-foreground rounded-md h-10 px-4 ...">Start trial</button>`],
      ['p', 'With the default theme, `bg-primary` is near-black. With the stripe.com theme it is `#533afd`, `text-primary-foreground` is white (6.19:1 contrast, which passes AA), and `rounded-md` follows the 8px `--radius`. Every variant (`secondary`, `outline`, `ghost`) shifts the same way, because they all read the same variables.'],
      ['h2', 'Choosing the source site'],
      ['ul', [
        'For your own product, point it at your production marketing site or app. That is where the brand is most complete.',
        'For a new product with no site yet, read a few sites whose feel you want and compare them with `npx designlang brands a.com b.com c.com` before picking one to start from.',
        'Read the page that uses the most components. A pricing page often has buttons, cards, badges and toggles all at once: `npx designlang stripe.com/pricing --framework shadcn`.',
        'If the result picks the wrong primary, pass `--palette 8` to merge near-duplicates, or edit the one variable by hand. It is a CSS file.',
      ]],
      ['h2', 'Keep AI-written components on the theme'],
      ['p', 'AI editors often bypass the variables and write `bg-[#3b82f6]` straight into a component. Run `npx designlang check src` on the result to catch it, and give the editor your tokens through MCP so it uses `bg-primary` in the first place. The [MCP guide](/guides/cursor-claude-design-system-mcp) shows the setup.'],
      ['callout', 'To move a whole shadcn app onto another site’s design in one pull request, use [Re-theme](/retheme).', 'note'],
    ],
    faq: [
      ['Does it change my components?', 'No. It writes CSS variables only. Your components stay as they are and pick up the new values.'],
      ['Can I make a shadcn theme from a site that is not mine?', 'Yes, for study and prototypes. Ship your own brand in production.'],
    ],
    related: [
      { label: 'Convert a website to a Tailwind theme', href: '/guides/website-to-tailwind-theme' },
      { label: 'Re-theme your repo', href: '/retheme' },
      { label: 'Notion design system', href: '/design-system/notion' },
      { label: 'Linear design system', href: '/design-system/linear' },
      { label: 'Getting started', href: '/docs/getting-started' },
    ],
  },

  {
    slug: 'monitor-competitor-website-changes',
    title: 'How to monitor competitor website design changes',
    metaTitle: 'Monitor competitor website changes (design and brand)',
    description: 'Track when a competitor changes its colours, fonts, spacing or components. Compare sites from the CLI, keep a history, and get alerts on real changes.',
    keyword: 'monitor competitor website changes',
    updated: '2026-11-03',
    definition: 'To monitor a competitor’s website design, record its design system on a schedule and compare readings: `npx designlang <url>` saves a snapshot to history, `designlang diff` compares two sites, and `designlang watch` rechecks a URL on an interval and reports token changes.',
    totalTime: 'PT10M',
    steps: [
      { name: 'Take a baseline reading', text: 'Run npx designlang competitor.com. Each run is saved to the local history.' },
      { name: 'Compare against your own site', text: 'Run npx designlang diff yoursite.com competitor.com to see colours, fonts, spacing, accessibility and components side by side.' },
      { name: 'Review the history', text: 'Run npx designlang history competitor.com to see every saved reading as a table.' },
      { name: 'Watch for changes', text: 'Run npx designlang watch competitor.com --interval 1440 to recheck once a day, or use designlang Cloud monitoring for scheduled checks with alerts.' },
    ],
    blocks: [
      ['p', 'Page-change monitors tell you that some text moved. That is noise for a design team. What you want to know is whether a competitor changed its primary colour, swapped its typeface, tightened its spacing or shipped a new button style. Those are design-system changes, and they usually come before a rebrand or a repositioning.'],
      ['p', 'designlang compares design tokens, not pixels or text, so a new blog post does not count as a change and a new brand purple does.'],
      ['h2', 'Take a baseline'],
      ['p', 'Every extraction is saved to a local history unless you pass `--no-history`.'],
      ['code', 'npx designlang stripe.com'],
      ['p', 'Run it again next week, or whenever you want a new reading. Then look at the history:'],
      ['code', `$ npx designlang history stripe.com

# Design History: stripe.com

31 snapshots recorded.

| Date      | Colors                  | Fonts     | Spacing | A11y | CSS Vars |
|-----------|-------------------------|-----------|---------|------|----------|
| 9/15/2026 | 28 (primary: #533afd)   | sohne-var | 13 vals | 75%  | 719      |
| 8/31/2026 | 29 (primary: #533afd)   | sohne-var | 13 vals | 79%  | 719      |
| 6/12/2026 | 29 (primary: #533afd)   | sohne-var | 13 vals | 79%  | 694      |
| 5/21/2026 | 29 (primary: #533afd)   | sohne-var | 13 vals | 79%  | 688      |`],
      ['p', `${RUN} The history is from one machine’s real readings, trimmed. Even this short table says something: the primary and font held steady from May to September, while CSS variables grew from 688 to 719 and the accessibility score slipped from 79% to 75%. The system was growing, and a pair that passed contrast in August no longer did in September.`],
      ['h2', 'Compare two sites'],
      ['p', '`designlang diff` reads two sites and writes a Markdown and an HTML comparison. Use it to put your site next to a competitor’s:'],
      ['code', `$ npx designlang diff stripe.com linear.app

  ✓ diff.md — Markdown comparison
  ✓ diff.html — Visual comparison

  ≠ Colors — primary: #533afd → #5e6ad2
  ≠ Accessibility — WCAG score: 75% → 100%`],
      ['p', 'The Markdown report goes deeper. From the same run:'],
      ['code', `## Typography

**Only in Site A:** \`sohne-var\`
**Only in Site B:** \`Inter Variable\`, \`Berkeley Mono\`

## Components

**Only in Site A:** \`progressBars\`
**Only in Site B:** \`avatars\`
**Shared:** \`buttons\`, \`cards\`, \`inputs\`, \`links\`, \`navigation\`, \`footer\`, \`modals\`, \`dropdowns\`, \`badges\`, \`switches\``],
      ['p', 'Open `diff.html` for swatches side by side. To compare more than two brands at once, use `npx designlang brands stripe.com linear.app vercel.com`. For a scored head-to-head card you can share, use `npx designlang battle stripe.com linear.app`.'],
      ['h2', 'Watch on a schedule'],
      ['p', '`designlang watch` keeps running and rechecks a URL on an interval in minutes:'],
      ['code', 'npx designlang watch stripe.com --interval 1440'],
      ['p', 'That is one check a day. It works well on a spare machine or in a long-running container. For a scheduled job instead, run a plain extraction from cron or a CI schedule and compare readings with `history`.'],
      ['h3', 'From CI'],
      ['code', `# .github/workflows/competitor.yml
on:
  schedule:
    - cron: '0 7 * * 1'   # Mondays 07:00 UTC
jobs:
  read:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/setup-node@v4
        with: { node-version: '22' }
      - run: npx designlang stripe.com --json > stripe.json
      - uses: actions/upload-artifact@v4
        with: { name: stripe-design, path: stripe.json }`],
      ['p', 'Each weekly artifact is a full reading you can diff later.'],
      ['h3', 'Pull out only what you care about'],
      ['p', 'The `--json` output is the whole extraction, which is large. For an alert you usually want a few fields. A small script that compares this week with last week:'],
      ['code', `npx designlang stripe.com --json > this-week.json
node -e "
  const a = require('./last-week.json'), b = require('./this-week.json');
  const pick = (d) => ({ primary: d.colors?.primary?.hex, fonts: (d.typography?.families || []).map((f) => f.name) });
  console.log(JSON.stringify({ before: pick(a), after: pick(b) }, null, 2));
"`],
      ['p', 'Check the field names against your own JSON first; top-level keys include `colors`, `typography`, `spacing`, `borders`, `shadows`, `components` and `accessibility`.'],
      ['h2', 'What counts as a meaningful change'],
      ['ul', [
        'A new primary or accent colour. This is the clearest rebrand signal.',
        'A font family change, or a new weight in heavy use.',
        'A shift in the spacing base or radius scale, which usually means a new component library.',
        'New or removed component types in the diff (for example avatars or pricing tables appearing).',
        'An accessibility score that drops, which often means a new section shipped without review.',
      ]],
      ['p', 'Colours are compared in a perceptual colour space, so a shift you cannot see is not reported as a change.'],
      ['h2', 'The hosted version'],
      ['p', 'Running watchers yourself works for one or two sites. designlang Cloud does the scheduling for you:'],
      ['ul', [
        '[Monitoring](/docs/cloud-monitoring) rechecks a URL daily, every 3 days or weekly. When something looks different it reads the page again and only alerts if both reads agree. Pro is $9 a month with 10 monitors.',
        '[Competitor Watch](/docs/cloud-competitor-watch) holds your site and up to four competitors, keeps a weekly snapshot of each, shows them side by side and emails a weekly digest of who changed what. It is included in Pro.',
        '[Design intelligence](/intel) turns those readings into a written brief on a competitor’s design system and how it is moving.',
      ]],
    ],
    faq: [
      ['Does monitoring a competitor’s site break their terms?', 'designlang loads public pages once per check, the same as a visitor. Keep the interval reasonable (daily or weekly) and read only public pages.'],
      ['Will it alert on every content update?', 'No. It compares design tokens, so new copy, images or blog posts do not count. A changed colour, font, spacing step or component does.'],
      ['Can I see what the site looked like before?', 'The local history keeps the tokens of every reading. designlang Cloud also keeps screenshots and a [Time Machine](/features/time-machine) view of past designs.'],
    ],
    related: [
      { label: 'Competitor design intelligence', href: '/intel' },
      { label: 'Competitor Watch docs', href: '/docs/cloud-competitor-watch' },
      { label: 'Monitoring docs', href: '/docs/cloud-monitoring' },
      { label: 'Linear design system', href: '/design-system/linear' },
      { label: 'Run a design system audit', href: '/guides/design-system-audit' },
    ],
  },

  {
    slug: 'design-system-audit',
    title: 'How to run a design system audit on any website',
    metaTitle: 'Design system audit: score any website in minutes',
    description: 'Audit a site’s design system for colour sprawl, off-scale spacing, contrast failures and design debt, with a scored report and a ranked fix plan.',
    keyword: 'design system audit',
    updated: '2026-11-03',
    definition: 'A design system audit measures how consistently a product uses its own tokens; with designlang you run `designlang score <url>` for a 0 to 100 quality score, `designlang debt <url>` for token coverage and a ranked consolidation plan, and `designlang check` to find off-system values in your code.',
    totalTime: 'PT10M',
    steps: [
      { name: 'Score the live site', text: 'Run npx designlang score yoursite.com for a 0 to 100 score across colour, type, spacing, shadows, radii, accessibility and tokenisation.' },
      { name: 'Measure design debt', text: 'Run npx designlang debt yoursite.com for token coverage by category, hotspots and a ranked consolidation plan.' },
      { name: 'Check accessibility', text: 'Open the accessibility section of the design-language report, or run npx designlang robustness yoursite.com for WCAG 2.2 checks.' },
      { name: 'Lint the codebase', text: 'Run npx designlang check src --tokens tokens.json to find hardcoded and off-scale values in source.' },
      { name: 'Gate it in CI', text: 'Add designlang debt --fail-under or the Preview Gate GitHub Action so the score cannot slip unnoticed.' },
    ],
    blocks: [
      ['p', 'A design system audit answers one question: does the product actually use its design system? Most do not, fully. Over time teams add one-off colours, spacing values that are almost on the scale, a third shade of grey, and an `!important` to win a specificity fight. AI-written code speeds this up, because a model that has not seen your tokens writes new values every time.'],
      ['p', 'A manual audit means screenshots, a spreadsheet and a week. designlang does the counting from the live site in under a minute, so you can spend the time on decisions.'],
      ['h2', 'Step 1: score the system'],
      ['code', 'npx designlang score stripe.com'],
      ['p', `The real result for stripe.com. ${RUN}`],
      ['code', `  Design System Score
  https://stripe.com

    87/100  Grade: B

  Color Discipline     ████████████████░░░░ 80
  Typography           ██████████████████░░ 92
  Spacing System       ████████████████████ 100
  Shadows              ████████████████████ 100
  Border Radii         ██████████████████░░ 90
  Accessibility        ███████████████░░░░░ 75
  Tokenization         ████████████████████ 100

  Strengths:
  ✓ Consistent typography system
  ✓ Well-defined spacing scale
  ✓ Clean elevation system
  ✓ Consistent border radii
  ✓ Good CSS variable tokenization

  Issues:
  ! 3 WCAG contrast failures
  ! 58% of CSS is unused — consider purging
  ! 7817 duplicate CSS declarations`],
      ['p', 'The score is a quick read of discipline. Stripe’s spacing and shadows are tight; its weakest area is contrast.'],
      ['h2', 'Step 2: measure design debt'],
      ['p', 'The score says how consistent a system looks. `designlang debt` says how much of the CSS actually uses tokens, and what to fix first:'],
      ['code', `$ npx designlang debt stripe.com

Design Debt  https://stripe.com/ae
Score 72/100  Grade C  (97 after the plan)

Breakdown
  Token coverage   61
  Duplication      72
  Specificity      96
  Variables        73

Token coverage by category
  Colour    71.7%  967/1349 tokenised, 171 distinct hardcoded (129 after merging)
  Spacing   62.4%  739/1185 tokenised, 46 distinct hardcoded (29 after merging)
  Radius    79.7%  216/271 tokenised, 13 distinct hardcoded (9 after merging)
  Type      25.6%  150/585 tokenised, 28 distinct hardcoded (19 after merging)

Hotspots
  3 !important, 79 high-specificity selectors (2 with an id), 248 of 915 variables unused

Consolidation plan
   1. Use the tokens you already have for 431 hardcoded spacing values  +7
   2. Use the tokens you already have for 345 hardcoded font sizes  +5
   3. Use the tokens you already have for 122 hardcoded colours  +4
   4. Remove 248 unused CSS variables  +3
   5. Add tokens for 17 repeated colours (96 uses)  +1
   6. Flatten 79 high-specificity selectors  +1`],
      ['p', 'This is the useful part of an audit: a ranked list. On stripe.com, type is the least tokenised category at 25.6%, and the top three fixes are all "use the tokens you already have". Nothing new needs designing to gain 16 points.'],
      ['p', '`debt` also takes a stylesheet, a folder or a glob, so you can audit your own build output instead of a URL: `npx designlang debt dist/**/*.css`.'],
      ['h2', 'Step 3: check accessibility'],
      ['p', 'Every extraction writes an accessibility section into the design-language report, listing each text and background pair with its contrast ratio. From the stripe.com report:'],
      ['code', `## Accessibility (WCAG 2.1)

**Overall Score: 75%** — 9 passing, 3 failing color pairs

| Foreground | Background | Ratio  | Level | Used On  |
|------------|------------|--------|-------|----------|
| #ffffff    | #e3ecf7    | 1.19:1 | FAIL  | h4 (3x)  |

| Foreground | Background | Ratio  | Level |
|------------|------------|--------|-------|
| #ffffff    | #533afd    | 6.19:1 | AA    |`],
      ['p', 'For a deeper pass, `npx designlang robustness <url>` simulates colour-vision deficiencies and runs WCAG 2.2 checks for target size, focus visibility and 320px reflow.'],
      ['h2', 'Step 4: lint the code'],
      ['p', 'The live site is the result. The cause is in the source. `designlang check` reads your components and flags hardcoded colours, off-scale spacing and radii, and fonts outside the system, each with the nearest token:'],
      ['code', `src/Button.tsx
     3:73  warn   13px is not on the spacing scale. Nearest is 1px (1px).  spacing/off-scale
     3:99  warn   6 is not on the radius scale. Nearest is 4px (4px).  radius/off-scale
     3:115 error  "Inter" is not a font in this system. Nearest is "sohne-var".  font-family/off-system

1 errors, 3 warnings, 1 info in 1 file(s). 33% on-brand. 2 fixable.`],
      ['p', 'Run `--fix` to apply safe fixes, or `--format markdown` to paste the findings into an audit document.'],
      ['h2', 'Step 5: keep it from slipping'],
      ['p', 'An audit is a snapshot. To hold the line, put a threshold in CI:'],
      ['code', `# fail the build if design debt drops below 70
npx designlang debt dist --fail-under 70

# fail on hardcoded or off-system values in changed code
npx designlang check src --tokens tokens.json --fail-on error --format github`],
      ['p', 'The [GitHub Action](/docs/github-action) does the same on every preview deploy and comments on the pull request.'],
      ['h2', 'Reading the results honestly'],
      ['ul', [
        'A homepage is a sample. Use `--pages 5` or `designlang site` for a fuller picture.',
        'Unused CSS figures come from one page load, so CSS used on other pages counts as unused.',
        'A high score does not mean a good design, only a consistent one.',
      ]],
      ['callout', 'For a team-wide view, [Design Debt](/features/design-debt) in designlang Cloud tracks the score over time and can open a draft pull request that applies the consolidation plan.', 'note'],
    ],
    faq: [
      ['What is a good design system score?', 'There is no universal bar. Use the first score as a baseline and track the direction. The categories matter more than the total: a 100 on spacing and a 60 on colour tells you where to work.'],
      ['How is design debt different from the score?', 'The score rates the consistency of the values a page shows. Debt measures how much of the CSS uses tokens instead of hardcoded values, and ranks the fixes by how much they would help.'],
      ['Can I audit a site I do not own?', 'Yes. Reading a public page is the same as visiting it. It is a useful way to benchmark against competitors.'],
    ],
    related: [
      { label: 'Design Debt', href: '/features/design-debt' },
      { label: 'GitHub Action docs', href: '/docs/github-action' },
      { label: 'Make Cursor and Claude follow your design system', href: '/guides/cursor-claude-design-system-mcp' },
      { label: 'Stripe design system', href: '/design-system/stripe' },
      { label: 'Brand Guard', href: '/guard' },
    ],
  },
];

// The public site keeps the CLI guides, cleaned of hosted-product mentions.
export const GUIDES = ALL_GUIDES
  .filter((g) => g.slug !== 'monitor-competitor-website-changes')
  .map((g) => ({
    ...g,
    description: g.description,
    steps: (g.steps || []).filter((st) => isPublicText(st)),
    blocks: publicBlocks(g.blocks),
    faq: publicFaq(g.faq),
    related: (g.related || []).filter((r) => isPublicText(r)),
  }));

export function getGuide(slug) {
  return GUIDES.find((g) => g.slug === slug) || null;
}
