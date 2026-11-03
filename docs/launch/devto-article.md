---
title: "Your AI writes generic UI because it has never seen your design system"
published: false
description: "Extract the real design tokens from any live website and give them to Cursor and Claude Code over MCP, so generated UI stays on-brand."
tags: webdev, ai, css, opensource
canonical_url:
cover_image:
---

Ask Cursor, Claude Code or v0 for a pricing section and you get a good pricing section. You also get the same one everybody else gets: rounded white cards, an indigo button, Inter at 16px, a 24px gap. It's the average of the training data, and it looks like it.

That isn't a model problem. The model has never been told what your product looks like. A Tailwind config with `primary: '#4f46e5'` left over from a template tells it even less.

This post shows a way to fix the input: read the design system off a live website, write it as tokens your stack already understands, and serve it to the editor so the model can look things up while it writes code. I'll use [designlang](https://github.com/Manavarya09/design-extract), an MIT-licensed CLI I maintain, but the workflow is the point; the steps are the same whatever you use to produce the tokens.

## Step 1: read the design system from the site

```bash
npx designlang linear.app
```

You need Node 20 or later. There's no account or API key. The first run fetches a Chromium build; if you'd rather use the Chrome you already have, add `--system-chrome`.

What happens: a headless browser loads the page, waits for it to settle, then walks the rendered DOM and reads computed styles. That matters. It isn't parsing the CSS files and guessing which rules win; it reads the values the browser actually applied to each element, and counts them.

The output lands in `./design-extract-output/`. The files you'll use most:

| File | What it's for |
|---|---|
| `*-design-tokens.json` | W3C DTCG tokens, in primitive, semantic and composite layers |
| `*-tailwind.config.js` | Drop-in Tailwind theme |
| `*-shadcn-theme.css` | shadcn/ui `globals.css` variables |
| `*-variables.css` | Plain CSS custom properties |
| `*-figma-variables.json` | Figma Variables import |
| `*-design-language.md` | A long markdown description of the whole system, written for LLMs |
| `*-mcp.json` | The payload the MCP server reads |

## Step 2: look at what it found

Open the design-language markdown first. For linear.app it starts with the colour roles and how often each is used:

| Role | Hex | Usage count |
|---|---|---|
| Primary | `#e4f222` | 2 |
| Secondary | `#5e6ad2` | 3 |
| Accent | `#00ff05` | 19 |

and the neutrals, where the real volume is: `#f7f8f8` on 6,042 elements, `#62666d` on 719, `#d0d6e0` on 368.

This is the most useful thing a model can learn about a brand, and it's invisible in a screenshot. Linear's interface is almost entirely neutrals; the bright accent appears on a couple of elements. A model that only knows "Linear's brand colour is yellow-green" will paint buttons with it. A model that sees the counts won't.

The same file has the type scale (Linear's h1 is 64px at weight 510 with -1.408px letter-spacing; body text is 14px/21px), the spacing steps, radii, shadows, breakpoints, transition durations and easing curves, the recurring components with their variants, and WCAG contrast results for the text and background pairs it found.

If you don't want to install anything yet, the [gallery](https://designlang.app/gallery) has 37 of these extractions (Stripe, Vercel, Notion, Figma and others) with the files to download.

## Step 3: put the tokens in your project

For a Tailwind project, the simplest route is to use the generated config as a preset:

```js
// tailwind.config.js
import brand from './design-extract-output/linear-app-tailwind.config.js';

export default {
  presets: [brand],
  content: ['./src/**/*.{js,jsx,ts,tsx}'],
};
```

For shadcn/ui, copy the variables from `*-shadcn-theme.css` into your `globals.css`. They use the variable names shadcn components already read (`--background`, `--foreground`, `--primary` and so on), so existing components pick them up.

For anything else, `*-variables.css` is plain custom properties, and the DTCG JSON works with Style Dictionary or any tool that reads the W3C format.

If you want it written into a project for you, `designlang apply <url> -d ./app` detects the framework and writes the tokens.

## Step 4: let the editor ask for tokens

Static tokens help, but the model still has to know they exist and use them. The better setup is to let it query the system while it works. designlang ships a stdio MCP server:

```bash
designlang mcp --output-dir ./design-extract-output
```

Add it to Claude Code:

```bash
claude mcp add designlang -- npx -y designlang mcp --output-dir ./design-extract-output
```

or to Cursor, in `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "designlang": {
      "command": "npx",
      "args": ["-y", "designlang", "mcp", "--output-dir", "./design-extract-output"]
    }
  }
}
```

The server exposes the tokens, semantic regions, component clusters and CSS health as resources, plus tools such as `search_tokens`, `find_nearest_color` and `get_region`. In practice the useful moment is when the model is about to write a hex value: it can call `find_nearest_color` and get the token name back instead.

You can also generate rule files for agents that read them: `npx designlang linear.app --emit-agent-rules` writes Cursor, Claude Code and generic agent rule files next to the tokens.

## Step 5: catch drift in review

Models still slip. The cheap guard is a linter that knows the system:

```bash
npx designlang check src/ --tokens ./design-extract-output/linear-app-design-tokens.json
```

It flags hard-coded colours, spacing, radii and fonts that aren't in the system and suggests the nearest token. `--fix` writes the safe fixes; `--diff` prints them instead. In GitHub Actions, `--format github` turns findings into annotations on the PR.

Two more CI-friendly commands, both of which exit non-zero on failure:

```bash
designlang drift https://yourapp.com --tokens ./src/tokens.json   # live site vs your token file
designlang visual-diff https://staging.yourapp.com https://yourapp.com
```

## Where this works less well

Being honest about the limits saves you time:

- **Canvas and WebGL.** If a site draws its UI in a canvas, there's no DOM to read.
- **A/B tests and personalisation.** Two runs can see two different pages. Pin a run you trust and diff against it.
- **Inferred roles.** "Primary", "surface" and "muted" are guessed from usage and context. They're usually right; check them before you build on them. Single-image hero pages are the most common miss.
- **One page is not a system.** A homepage under-represents forms, tables and empty states. `--pages 5` reads more canonical pages, and `designlang site <url>` reconciles a whole site into one system with a consistency grade.
- **Licensing.** Reading a site's tokens is not a licence to use its fonts or brand. Use another company's system for prototypes, internal tools and learning, and your own brand's system for what you ship.

## The short version

1. `npx designlang <your-site>` to get the real tokens.
2. Drop the Tailwind, shadcn or CSS output into the project.
3. Run `designlang mcp` and connect it to your editor.
4. Add `designlang check` to CI.

The generated UI won't be perfect, but it will stop looking like every other AI-built screen, because the model finally knows what yours looks like.

The CLI is MIT and lives at [github.com/Manavarya09/design-extract](https://github.com/Manavarya09/design-extract). Issues with a URL where the extraction is wrong are the most useful thing you can send.

*Disclosure: I build designlang. There's a paid hosted version (re-theming a repo via PR, brand rules served over MCP with PR checks, competitor design briefs), but everything in this post uses the free CLI.*
