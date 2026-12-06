# Credits

All 18 website sections and all the UI components were written for this library. No component code, markup or copy was taken from another library. The interactive UI components import Radix UI primitives as a dependency for focus handling, layering and keyboard behaviour; the markup and styling around them are ours.

Nothing comes from React Bits, Aceternity UI, Hover.dev, Tailwind Plus or Catalyst, 21st.dev, or any paid tier of any library.

| Source | By | Licence | How it is used | In what you install? |
| --- | --- | --- | --- | --- |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | shadcn | MIT | The conventions the sections follow (colour variable names, the registry format) and the cn() helper. The pack does not ship cn(); the shadcn CLI adds the project’s own copy. The “Not fitted” preview uses shadcn/ui’s stock neutral theme values. | Conventions only |
| [Radix UI](https://github.com/radix-ui/primitives) | WorkOS | MIT | The unstyled primitives under the interactive UI components: dialog, drawer, menus, select, popover, tabs, accordion, tooltip, toast, switch, checkbox, radio group and Slot. Imported from the radix-ui package, not copied; each file that uses it says so in its first lines. The website sections do not use it. | Installed as a dependency of the UI components that use it |
| [Tailwind CSS](https://github.com/tailwindlabs/tailwindcss) | Tailwind Labs | MIT | The sections are styled with Tailwind utility classes. Tailwind’s compiler builds the preview stylesheet on this site. | Required in your project |
| [clsx](https://github.com/lukeed/clsx) | Luke Edwards | MIT | Inside cn(), in the previews. | Installed by the shadcn CLI |
| [tailwind-merge](https://github.com/dcastil/tailwind-merge) | Dany Castillo | MIT | Inside cn(), in the previews. | Installed by the shadcn CLI |
| [React](https://github.com/facebook/react) | Meta Platforms | MIT | The sections are React components. | Required in your project |
| [Inter](https://github.com/rsms/inter) | The Inter Project Authors | SIL Open Font License 1.1 | The typeface in the Stripe and Linear previews (files from Fontsource). | Previews only |
| [IBM Plex Sans](https://github.com/IBM/plex) | IBM Corp. | SIL Open Font License 1.1 | The typeface in the PostHog preview (files from Fontsource). | Previews only |
| [Fontsource](https://github.com/fontsource/fontsource) | Ayuhito and contributors | MIT | The packaged font files for Inter and IBM Plex Sans that the previews serve. | Previews only |
| [esbuild](https://github.com/evanw/esbuild) | Evan Wallace | MIT | Bundles the script that makes the interactive previews work on this site. | Previews only |
| [WAI-ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/) | W3C | W3C Software and Document License | The keyboard behaviour of the questions list follows the accordion pattern as described, and the hand-written combobox, command palette, calendar grid and sortable table follow the combobox, grid and table patterns. No example code was copied. | Guidance only |

The fitted previews use values designlang read from the public sites of Stripe, Linear and PostHog. Those companies are not affiliated with designlang. Harbor, its customers and the people quoted in the sections are made up.
