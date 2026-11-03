# Show HN (draft)

HN rules that apply (news.ycombinator.com/showhn.html): Show HN is for something people can try. Don't use a landing page or a signup wall as the link. No superlatives or marketing language in the title. Don't ask for upvotes, and don't have friends upvote or comment.

Link to the GitHub repo, so readers can try the CLI without signing up.

## Title

Show HN: designlang – read a website's design system into tokens and an MCP server

(78 characters. HN cuts titles at 80.)

Alternative: Show HN: designlang – extract design tokens from any URL for your AI editor

## URL

https://github.com/Manavarya09/design-extract

## First comment

Hi HN. designlang is a CLI that opens a URL in headless Chromium and reads the design system from what the browser actually computed: colours with their roles and usage counts, the type scale, spacing, radii, shadows, breakpoints, transitions and keyframes, and recurring components with their variants.

    npx designlang stripe.com

That writes about 17 files into ./design-extract-output: W3C DTCG tokens (primitive, semantic and composite layers), a Tailwind config, a shadcn/ui globals.css, CSS custom properties, Figma variables, a long markdown description meant for LLMs, and prompt files for v0, Lovable, Cursor and Claude. It's MIT licensed and needs Node 20+. No account.

Why I built it: most of the UI I write now starts as model output, and model output has a house style. Ask for a settings page and you get the same card, the same indigo, the same spacing everyone gets. Giving the model the real system fixes most of that. `designlang mcp` runs a stdio MCP server over the extraction, with tools like search_tokens and find_nearest_color, so Claude Code or Cursor can look values up while writing code instead of guessing.

Some implementation notes that might interest people here:

- Colours are clustered and compared in OKLab, so near-duplicates (#f7f8f8 vs #f8f8f8) collapse and drift reports ignore changes you can't see.
- Network idle is capped at 5 seconds. Sites with analytics beacons never go idle, and waiting on Playwright's default 30s was the biggest cost on busy pages.
- `designlang check src/` lints source for hard-coded colours, spacing, radii and fonts that aren't in the system and suggests the nearest token. It has a GitHub annotations output for CI.
- `designlang drift`, `lint` and `visual-diff` exit non-zero, so they work as CI gates.

Where it's weak: sites that draw everything in canvas or WebGL give it little to read; heavily A/B-tested pages can give different results run to run; and "semantic" roles (primary, surface, muted) are inferred from usage, so they're sometimes wrong. There's a gallery of 37 real extractions at designlang.app/gallery if you want to judge the output without installing anything.

There is a paid hosted side (re-theming a repo via PR, brand rules served over MCP with PR checks, and competitor briefs), but the CLI is the whole extraction engine and stays free.

I'd like to hear where the output is wrong on sites you know well.
