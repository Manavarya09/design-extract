// Every third-party source the Website pack and its previews use, with its
// licence. The credits page and registry/CREDITS.md are both written from
// this list. Licences were read from each project's own LICENSE file on
// 6 December 2026.

export const ORIGINAL = 'All 18 sections were written for this pack. No component code, markup or copy was taken from another library.';

export const CREDITS = [
  { name: 'shadcn/ui', by: 'shadcn', licence: 'MIT', url: 'https://github.com/shadcn-ui/ui', used: 'The conventions the sections follow (colour variable names, the registry format) and the cn() helper. The pack does not ship cn(); the shadcn CLI adds the project’s own copy. The “Not fitted” preview uses shadcn/ui’s stock neutral theme values.', shipped: 'Conventions only' },
  { name: 'Tailwind CSS', by: 'Tailwind Labs', licence: 'MIT', url: 'https://github.com/tailwindlabs/tailwindcss', used: 'The sections are styled with Tailwind utility classes. Tailwind’s compiler builds the preview stylesheet on this site.', shipped: 'Required in your project' },
  { name: 'clsx', by: 'Luke Edwards', licence: 'MIT', url: 'https://github.com/lukeed/clsx', used: 'Inside cn(), in the previews.', shipped: 'Installed by the shadcn CLI' },
  { name: 'tailwind-merge', by: 'Dany Castillo', licence: 'MIT', url: 'https://github.com/dcastil/tailwind-merge', used: 'Inside cn(), in the previews.', shipped: 'Installed by the shadcn CLI' },
  { name: 'React', by: 'Meta Platforms', licence: 'MIT', url: 'https://github.com/facebook/react', used: 'The sections are React components.', shipped: 'Required in your project' },
  { name: 'Inter', by: 'The Inter Project Authors', licence: 'SIL Open Font License 1.1', url: 'https://github.com/rsms/inter', used: 'The typeface in the Stripe and Linear previews (files from Fontsource).', shipped: 'Previews only' },
  { name: 'IBM Plex Sans', by: 'IBM Corp.', licence: 'SIL Open Font License 1.1', url: 'https://github.com/IBM/plex', used: 'The typeface in the PostHog preview (files from Fontsource).', shipped: 'Previews only' },
  { name: 'Fontsource', by: 'Ayuhito and contributors', licence: 'MIT', url: 'https://github.com/fontsource/fontsource', used: 'The packaged font files for Inter and IBM Plex Sans that the previews serve.', shipped: 'Previews only' },
  { name: 'esbuild', by: 'Evan Wallace', licence: 'MIT', url: 'https://github.com/evanw/esbuild', used: 'Bundles the script that makes the interactive previews work on this site.', shipped: 'Previews only' },
  { name: 'WAI-ARIA Authoring Practices', by: 'W3C', licence: 'W3C Software and Document License', url: 'https://www.w3.org/WAI/ARIA/apg/', used: 'The keyboard behaviour of the questions list follows the accordion pattern as described. No example code was copied.', shipped: 'Guidance only' },
];

export const NOT_USED = 'Nothing comes from React Bits, Aceternity UI, Hover.dev, Tailwind Plus or Catalyst, 21st.dev, or any paid tier of any library.';

export const BRAND_NOTE = 'The fitted previews use values designlang read from the public sites of Stripe, Linear and PostHog. Those companies are not affiliated with designlang. Harbor, its customers and the people quoted in the sections are made up.';

export function creditsMarkdown() {
  const rows = CREDITS.map((c) => `| [${c.name}](${c.url}) | ${c.by} | ${c.licence} | ${c.used} | ${c.shipped} |`).join('\n');
  return `# Credits\n\n${ORIGINAL}\n\n${NOT_USED}\n\n| Source | By | Licence | How it is used | In the installed pack? |\n| --- | --- | --- | --- | --- |\n${rows}\n\n${BRAND_NOTE}\n`;
}
