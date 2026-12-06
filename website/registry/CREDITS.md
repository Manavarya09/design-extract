# Credits

All 18 sections were written for this pack. No component code, markup or copy was taken from another library.

Nothing comes from React Bits, Aceternity UI, Hover.dev, Tailwind Plus or Catalyst, 21st.dev, or any paid tier of any library.

| Source | By | Licence | How it is used | In the installed pack? |
| --- | --- | --- | --- | --- |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | shadcn | MIT | The conventions the sections follow (colour variable names, the registry format) and the cn() helper. The pack does not ship cn(); the shadcn CLI adds the project’s own copy. The “Not fitted” preview uses shadcn/ui’s stock neutral theme values. | Conventions only |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | Tailwind Labs | MIT | The sections are styled with Tailwind utility classes. Tailwind’s compiler builds the preview stylesheet on this site. | Required in your project |
| [clsx](https://github.com/lukeed/clsx) | Luke Edwards | MIT | Inside cn(), in the previews. | Installed by the shadcn CLI |
| [tailwind-merge](https://github.com/dcastil/tailwind-merge) | Dany Castillo | MIT | Inside cn(), in the previews. | Installed by the shadcn CLI |
| [React](https://github.com/facebook/react) | Meta Platforms | MIT | The sections are React components. | Required in your project |
| [Inter](https://github.com/rsms/inter) | The Inter Project Authors | SIL Open Font License 1.1 | The typeface in the Stripe and Linear previews (files from Fontsource). | Previews only |
| [IBM Plex Sans](https://github.com/IBM/plex) | IBM Corp. | SIL Open Font License 1.1 | The typeface in the PostHog preview (files from Fontsource). | Previews only |
| [Fontsource](https://github.com/fontsource/fontsource) | Ayuhito and contributors | MIT | The packaged font files for Inter and IBM Plex Sans that the previews serve. | Previews only |
| [esbuild](https://github.com/evanw/esbuild) | Evan Wallace | MIT | Bundles the script that makes the interactive previews work on this site. | Previews only |
| [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) | W3C | W3C Software and Document License | The keyboard behaviour of the questions list follows the accordion pattern as described. No example code was copied. | Guidance only |

The fitted previews use values designlang read from the public sites of Stripe, Linear and PostHog. Those companies are not affiliated with designlang. Harbor, its customers and the people quoted in the sections are made up.
