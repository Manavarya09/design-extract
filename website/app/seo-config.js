export const SITE_URL = 'https://designlang.app';
export const SITE_NAME = 'designlang';
export const TWITTER = '@manavaryasingh';

// Kept to search lengths: title <= 60 characters, description <= 160.
// The library leads (it is what designlang mostly is now); the CLI follows.
export const SITE_TITLE = 'designlang: free animated React components and UI sounds';

export const SITE_DESCRIPTION =
  'Free, open-source effects, interface motions, shadcn components, React Native screens and UI sounds, each one shadcn command. Plus a design-system CLI.';

// One clear, quotable definition, reused by llms.txt and JSON-LD.
export const DEFINITION =
  'designlang is a free, open-source library of animated effects, interface motions, React and Tailwind components, website sections, React Native screens and Web Audio interface sounds, each installed with one shadcn command and fitted to your brand, plus a CLI that reads any website\'s design system into tokens.';

// The meta keywords tag is ignored by Google; this short list is kept for
// other engines and as the SoftwareApplication keywords.
export const SITE_KEYWORDS = [
  'free animated react components', 'free shadcn components', 'shadcn registry',
  'react tailwind components', 'copy paste react components', 'shader background react',
  'animated backgrounds react', 'interface motion', 'spring animation css',
  'react native nativewind screens', 'ui sounds', 'web audio ui sounds',
  'design system extractor', 'npx designlang',
];

// Common questions (used both in JSON-LD FAQPage and the visible FAQ section).
// Phrasing is optimised for AI-Overview / Perplexity citation: each answer is
// self-contained, avoids "we" / "you", and starts with the noun.
export const FAQ = [
  {
    q: 'What is designlang?',
    a: 'designlang is a free, open-source library of animated effects, interface motions, React and Tailwind components, website sections, React Native screens and interface sounds. Each item installs into a project with one `npx shadcn add <url>` command and can be fitted to a brand\'s colours and type. designlang also includes a CLI, `npx designlang <url>`, that reads any website\'s design system into tokens.',
  },
  {
    q: 'Is designlang free?',
    a: 'Yes. Every item in the designlang library is free to use in personal and commercial projects, and its source is published under the MIT licence. The CLI is MIT-licensed on npm and GitHub and needs no account.',
  },
  {
    q: 'How do I install a designlang component?',
    a: 'Open the item at designlang.app/library, copy its install command, and run `npx shadcn@latest add https://designlang.app/r/<name>.json` in a React project that uses Tailwind CSS. The shadcn CLI copies the source file into the project, so the code can be edited like any other file.',
  },
  {
    q: 'Does designlang work with shadcn/ui?',
    a: 'Yes. designlang components and website sections are written to the shadcn/ui conventions (Tailwind CSS classes and CSS variables for colour) and are served from a shadcn-compatible registry at designlang.app/r. They sit next to existing shadcn/ui components and use the same theme variables.',
  },
  {
    q: 'How do designlang\'s interface sounds work?',
    a: 'designlang\'s interface sounds (taps, toggles, notifications, success and error) are made live in the browser with the Web Audio API, from a few oscillators and filtered noise. No audio file is downloaded. Each sound\'s pitch, tone and room can be changed, and each installs as a small TypeScript file with one command.',
  },
  {
    q: 'What are interface motions in designlang?',
    a: 'An interface motion in designlang describes how one part of an interface moves, such as a dialog opening, a sheet sliding up or a list reordering. Each one gives its spring or easing curve and where the numbers come from, and can be copied as CSS (including `linear()` springs) or as settings for the Motion package for React.',
  },
  {
    q: 'Does designlang have React Native components?',
    a: 'Yes. designlang includes mobile app screens for React Native styled with NativeWind (Tailwind classes for React Native). Each screen previews in a phone frame in the browser and installs with the same shadcn command as the web components.',
  },
  {
    q: 'What does the designlang CLI do?',
    a: 'Running `npx designlang <url>` opens a website in a headless browser and exports its design system: colours, typography, spacing, radii, shadows and motion. The output is W3C DTCG tokens, a Tailwind theme, CSS variables, a shadcn/ui theme, and rules files for AI coding agents such as Cursor and Claude Code. It also runs a local MCP server (`npx designlang mcp`).',
  },
];
