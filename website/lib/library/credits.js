// Every third-party source the library (the Website pack, the UI components,
// the effects) and its previews use, with its licence. The credits page and registry/CREDITS.md are both written from
// this list. Licences were read from each project's own LICENSE file on
// 6 December 2026.

export const ORIGINAL = 'All 18 website sections and all the UI components were written for this library, and so were most of the effects. The effects that were adapted from an MIT-licensed library say so on their own page and keep that library’s copyright and permission notice at the top of the file; the libraries are listed below. Some effects were reworked from sites we built ourselves. The interface motions and the small kit they share were written for this library and import no animation library; their timings follow published guidance (Material 3, Apple’s spring presets, the WAI-ARIA patterns) and the published defaults of open-source libraries (shadcn/ui, Radix, Base UI, Sonner, Vaul, cmdk and others), which each motion’s page names next to the number. Numbers were taken from those sources; no code or text was. The mobile app screens and their icons were written for this library; they import React Native, NativeWind and react-native-svg as dependencies. The interactive UI components import Radix UI primitives as a dependency for focus handling, layering and keyboard behaviour; the markup and styling around them are ours.';

import { FX_SOURCES, FX_ITEMS } from './effects.js';
import { PHOTOS } from './photos.js';

// The photographs in the demos, grouped by who took them.
export const PHOTO_NOTE = 'The photographs in the previews are from Unsplash and are free to use under the Unsplash licence. They were fetched through Lorem Picsum, resized, and are demo content only: nothing you install includes a photograph.';
export const PHOTO_CREDITS = Object.entries(PHOTOS).map(([name, p]) => ({ name, alt: p.alt, by: p.by, source: p.source }));

const adapted = Object.entries(FX_SOURCES).map(([name, s]) => {
  const items = FX_ITEMS.filter((e) => e.source && e.source.library === name);
  return items.length ? { name, by: s.copyright.replace(/^Copyright \(c\) (\d{4} )?/, ''), licence: s.licence, url: s.url, used: `${items.length === 1 ? 'One effect was' : `${items.length} effects were`} adapted from it: ${items.map((e) => e.name).join(', ')}. Each was rewritten onto this library’s theme variables and reduced-motion rules, and keeps the notice “${s.copyright}” with the MIT permission text in its file.`, shipped: 'Adapted source, notice kept' } : null;
}).filter(Boolean);

export const CREDITS = [
  { name: 'shadcn/ui', by: 'shadcn', licence: 'MIT', url: 'https://github.com/shadcn-ui/ui', used: 'The conventions the sections follow (colour variable names, the registry format) and the cn() helper. The pack does not ship cn(); the shadcn CLI adds the project’s own copy. The “Not fitted” preview uses shadcn/ui’s stock neutral theme values.', shipped: 'Conventions only' },
  { name: 'Radix UI', by: 'WorkOS', licence: 'MIT', url: 'https://github.com/radix-ui/primitives', used: 'The unstyled primitives under the interactive UI components: dialog, drawer, menus, select, popover, tabs, accordion, tooltip, toast, switch, checkbox, radio group and Slot. Imported from the radix-ui package, not copied; each file that uses it says so in its first lines. The website sections do not use it.', shipped: 'Installed as a dependency of the UI components that use it' },
  ...adapted,
  { name: 'React Native', by: 'Meta Platforms', licence: 'MIT', url: 'https://github.com/facebook/react-native', used: 'The mobile app screens are React Native components. The previews on this site do not load it: they run on a small stand-in written for this library.', shipped: 'Required in your app' },
  { name: 'NativeWind', by: 'Mark Lawlor', licence: 'MIT', url: 'https://github.com/nativewind/nativewind', used: 'The mobile app screens are styled with its class names.', shipped: 'Required in your app' },
  { name: 'react-native-svg', by: 'Software Mansion and contributors', licence: 'MIT', url: 'https://github.com/software-mansion/react-native-svg', used: 'The icons and drawings in the mobile app screens.', shipped: 'Required in your app' },
  { name: 'Tailwind CSS', by: 'Tailwind Labs', licence: 'MIT', url: 'https://github.com/tailwindlabs/tailwindcss', used: 'The sections are styled with Tailwind utility classes. Tailwind’s compiler builds the preview stylesheet on this site.', shipped: 'Required in your project' },
  { name: 'clsx', by: 'Luke Edwards', licence: 'MIT', url: 'https://github.com/lukeed/clsx', used: 'Inside cn(), in the previews.', shipped: 'Installed by the shadcn CLI' },
  { name: 'tailwind-merge', by: 'Dany Castillo', licence: 'MIT', url: 'https://github.com/dcastil/tailwind-merge', used: 'Inside cn(), in the previews.', shipped: 'Installed by the shadcn CLI' },
  { name: 'React', by: 'Meta Platforms', licence: 'MIT', url: 'https://github.com/facebook/react', used: 'The sections are React components.', shipped: 'Required in your project' },
  { name: 'Inter', by: 'The Inter Project Authors', licence: 'SIL Open Font License 1.1', url: 'https://github.com/rsms/inter', used: 'The typeface in the Stripe and Linear previews (files from Fontsource).', shipped: 'Previews only' },
  { name: 'IBM Plex Sans', by: 'IBM Corp.', licence: 'SIL Open Font License 1.1', url: 'https://github.com/IBM/plex', used: 'The typeface in the PostHog preview (files from Fontsource).', shipped: 'Previews only' },
  { name: 'Fontsource', by: 'Ayuhito and contributors', licence: 'MIT', url: 'https://github.com/fontsource/fontsource', used: 'The packaged font files for Inter and IBM Plex Sans that the previews serve.', shipped: 'Previews only' },
  { name: 'esbuild', by: 'Evan Wallace', licence: 'MIT', url: 'https://github.com/evanw/esbuild', used: 'Bundles the script that makes the interactive previews work on this site.', shipped: 'Previews only' },
  { name: 'WAI-ARIA Authoring Practices', by: 'W3C', licence: 'W3C Software and Document License', url: 'https://www.w3.org/WAI/ARIA/apg/', used: 'The keyboard behaviour of the questions list follows the accordion pattern as described, and the hand-written combobox, command palette, calendar grid and sortable table follow the combobox, grid and table patterns. No example code was copied.', shipped: 'Guidance only' },
];

export const NOT_USED = 'Nothing comes from React Bits, Aceternity UI, Hover.dev, Tailwind Plus or Catalyst, 21st.dev, or any paid tier of any library.';

export const BRAND_NOTE = 'The fitted previews use values designlang read from the public sites of Stripe, Linear and PostHog. Those companies are not affiliated with designlang. Harbor, its customers and the people quoted in the sections are made up.';

export function creditsMarkdown() {
  const rows = CREDITS.map((c) => `| [${c.name}](${c.url}) | ${c.by} | ${c.licence} | ${c.used} | ${c.shipped} |`).join('\n');
  const photos = PHOTO_CREDITS.map((p) => `| ${p.alt} | ${p.by} | [Unsplash](${p.source}) |`).join('\n');
  return `# Credits\n\n${ORIGINAL}\n\n${NOT_USED}\n\n| Source | By | Licence | How it is used | In what you install? |\n| --- | --- | --- | --- | --- |\n${rows}\n\n${BRAND_NOTE}\n\n## Photographs\n\n${PHOTO_NOTE}\n\n| Photograph | By | Source |\n| --- | --- | --- |\n${photos}\n`;
}
