export const SITE_URL = 'https://designlang.app';
export const SITE_NAME = 'designlang';
export const TWITTER = '@manavaryasingh';

// Positioning: AI writes most UI, and AI-built UI looks generic and
// off-brand. designlang reads any site's design system and makes your AI build
// on-brand, through three paid jobs on top of the free CLI. Kept to search
// lengths: title <= 60 characters, description <= 160.
export const SITE_TITLE = 'designlang: make your AI build on-brand UI from any website';

export const SITE_DESCRIPTION =
  "Re-theme your app to any site's design in a pull request, keep Cursor and Claude on-brand, and watch competitors. Free open-source CLI: npx designlang <url>.";

// One clear, quotable definition, reused by llms.txt and JSON-LD.
export const DEFINITION =
  'designlang is an open-source tool that reads the design system of any live website (colors, typography, spacing, radii, shadows, motion and components) and exports it as W3C DTCG tokens, a Tailwind theme, CSS variables, a shadcn/ui theme and rules that AI coding agents such as Cursor and Claude Code follow.';

// The meta keywords tag is ignored by Google; this short list is kept for
// other engines and as the SoftwareApplication keywords.
export const SITE_KEYWORDS = [
  // The three jobs
  're-theme app to website design', 'brand guard', 'on-brand AI UI', 'brand rules MCP',
  'design system pull request check', 'competitor design monitoring', 'competitor pricing change alerts',
  // The CLI
  'design system extractor', 'extract design tokens from website', 'website to tailwind theme',
  'shadcn theme generator', 'W3C DTCG design tokens', 'design tokens for AI agents',
  'MCP server design system', 'Cursor design system rules', 'Claude Code design system',
  'design system audit', 'npx designlang', 'open source design extractor',
];

// Common questions (used both in JSON-LD FAQPage and the visible FAQ section).
// Phrasing is optimised for AI-Overview / Perplexity citation: each answer is
// self-contained, avoids "we" / "you", and starts with the noun.
export const FAQ = [
  {
    q: 'What is designlang?',
    a: 'designlang is an open-source CLI that crawls any live website with a headless browser and emits its complete design system: W3C DTCG tokens (primitive, semantic, composite), Tailwind config, CSS variables, Figma variables, shadcn/ui theme, plus native emitters for iOS SwiftUI, Android Jetpack Compose, Flutter and WordPress, and a print-ready brand-book PDF. It runs locally and ships an MCP server so Claude Code, Cursor and Windsurf can read live extractions as native tools.',
  },
  {
    q: 'What do the paid plans do?',
    a: 'Three jobs. Re-theme opens a pull request that puts an app in another site’s design: tokens, Tailwind config, shadcn components and fonts, with before and after screenshots and a brand-match score. Brand Guard serves brand rules to Cursor and Claude over MCP and checks every pull request for off-brand values, with a one-click fix commit. Competitor intel watches competitors’ key pages, alerts on pricing changes, rebrands and launches, and sends a weekly design brief. Pro is $9 a month, Team $29 and Agency $79.',
  },
  {
    q: 'How do I install designlang?',
    a: 'Run `npx designlang <url>` — no install, no account, no API key. The package is on npm as `designlang` and requires Node.js 20 or later. The full source is on GitHub at github.com/Manavarya09/design-extract under the MIT licence.',
  },
  {
    q: 'How is designlang different from Style Dictionary, Tokens Studio, Subframe, v0 and Builder.io?',
    a: 'Those tools take a Figma file or hand-authored tokens as input. designlang takes a live URL. It reads what your browser actually computes — colours, spacing, typography, motion, shadows, anatomy — directly from the rendered DOM. It outputs strict W3C DTCG with proper primitive / semantic / composite layering, runs a CSS health audit, performs WCAG remediation, and ships multi-platform emitters from one run.',
  },
  {
    q: 'Does designlang work with Claude Code, Cursor and Windsurf?',
    a: 'Yes. designlang ships a stdio MCP server (`designlang mcp`) that exposes extracted tokens, semantic regions, component clusters, CSS health and accessibility remediation as MCP resources and tools. The CLI also auto-generates `.cursor/rules/designlang.mdc`, `.claude/skills/designlang/SKILL.md`, `CLAUDE.md` fragments and `AGENTS.md` so any AI coding agent can read the system natively.',
  },
  {
    q: 'Is designlang free and open source?',
    a: 'Yes. designlang is MIT-licensed and fully open source on GitHub. The CLI is free with no signup and no limit. designlang.app gives 3 free live runs after sign-in; the paid plans add the three hosted jobs.',
  },
  {
    q: 'What output formats does designlang support?',
    a: 'W3C DTCG JSON, Tailwind CSS config, CSS custom properties, Figma Variables JSON, shadcn/ui theme, React / Vue / Svelte theme objects, iOS SwiftUI extensions, Android Compose Theme.kt + colors.xml, Flutter ThemeData, WordPress block theme (theme.json + style.css), agent rules (AGENTS.md, .cursorrules, Claude skills, MCP), motion tokens, typed component anatomy stubs, a brand voice/CTA pack, and a print-ready brand-book PDF with chapter bookmarks and an embedded tokens attachment.',
  },
  {
    q: 'Can I generate a brand-book PDF for any URL?',
    a: 'Yes. `npx designlang brand <url> --pdf` produces a 13-chapter brand-guidelines PDF with chapter page breaks, a running footer, an extracted-primary cover band, and (with `--attach-tokens`) the DTCG tokens JSON embedded as a PDF file attachment.',
  },
  {
    q: 'Does designlang extract motion, hover states and interaction design?',
    a: 'Yes. With the `--interactions` flag designlang captures hover, focus and active states for buttons, links and inputs, and reads all CSS transitions, easing functions and `@keyframes` animations into a motion-tokens DTCG file.',
  },
];
