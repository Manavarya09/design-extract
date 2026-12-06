# Credits

All 18 website sections and all the UI components were written for this library, and so were most of the effects. The effects that were adapted from an MIT-licensed library say so on their own page and keep that library’s copyright and permission notice at the top of the file; the libraries are listed below. Some effects were reworked from sites we built ourselves. The interface motions and the small kit they share were written for this library and import no animation library; their timings follow published guidance (Material 3, Apple’s spring presets, the WAI-ARIA patterns) and the published defaults of open-source libraries (shadcn/ui, Radix, Base UI, Sonner, Vaul, cmdk and others), which each motion’s page names next to the number. Numbers were taken from those sources; no code or text was. The mobile app screens and their icons were written for this library; they import React Native, NativeWind and react-native-svg as dependencies. The interactive UI components import Radix UI primitives as a dependency for focus handling, layering and keyboard behaviour; the markup and styling around them are ours.

Nothing comes from React Bits, Aceternity UI, Hover.dev, Tailwind Plus or Catalyst, 21st.dev, or any paid tier of any library.

| Source | By | Licence | How it is used | In what you install? |
| --- | --- | --- | --- | --- |
| [shadcn/ui](https://github.com/shadcn-ui/ui) | shadcn | MIT | The conventions the sections follow (colour variable names, the registry format) and the cn() helper. The pack does not ship cn(); the shadcn CLI adds the project’s own copy. The “Not fitted” preview uses shadcn/ui’s stock neutral theme values. | Conventions only |
| [Radix UI](https://github.com/radix-ui/primitives) | WorkOS | MIT | The unstyled primitives under the interactive UI components: dialog, drawer, menus, select, popover, tabs, accordion, tooltip, toast, switch, checkbox, radio group and Slot. Imported from the radix-ui package, not copied; each file that uses it says so in its first lines. The website sections do not use it. | Installed as a dependency of the UI components that use it |
| [Magic UI](https://github.com/magicuidesign/magicui) | Magic UI | MIT | 8 effects were adapted from it: Comic lettering, Hatched shadow, Loupe, Flicker squares, Meteor shower, Warp tunnel, Arriving list, Icon globe. Each was rewritten onto this library’s theme variables and reduced-motion rules, and keeps the notice “Copyright (c) Magic UI” with the MIT permission text in its file. | Adapted source, notice kept |
| [Animata](https://github.com/codse/animata) | Animata | MIT | 3 effects were adapted from it: Glitch, Light burst, Flock. Each was rewritten onto this library’s theme variables and reduced-motion rules, and keeps the notice “Copyright (c) Animata” with the MIT permission text in its file. | Adapted source, notice kept |
| [Eldora UI](https://github.com/karthikmudunuri/eldoraui) | Mudunuri Bhaskara Karthikeya Varma | MIT | 3 effects were adapted from it: Beam lanes, Character rain, Lifting tiles. Each was rewritten onto this library’s theme variables and reduced-motion rules, and keeps the notice “Copyright (c) Mudunuri Bhaskara Karthikeya Varma” with the MIT permission text in its file. | Adapted source, notice kept |
| [Cult UI](https://github.com/nolly-studio/cult-ui) | Jordan-Gilliam | MIT | 2 effects were adapted from it: Card carousel, Light board. Each was rewritten onto this library’s theme variables and reduced-motion rules, and keeps the notice “Copyright (c) 2023 Jordan-Gilliam” with the MIT permission text in its file. | Adapted source, notice kept |
| [Kokonut UI](https://github.com/kokonut-labs/kokonutui) | kokonutUI | MIT | 2 effects were adapted from it: Letter cradle, Liquid gauge. Each was rewritten onto this library’s theme variables and reduced-motion rules, and keeps the notice “Copyright (c) 2025 kokonutUI” with the MIT permission text in its file. | Adapted source, notice kept |
| [React Native](https://github.com/facebook/react-native) | Meta Platforms | MIT | The mobile app screens are React Native components. The previews on this site do not load it: they run on a small stand-in written for this library. | Required in your app |
| [NativeWind](https://github.com/nativewind/nativewind) | Mark Lawlor | MIT | The mobile app screens are styled with its class names. | Required in your app |
| [react-native-svg](https://github.com/software-mansion/react-native-svg) | Software Mansion and contributors | MIT | The icons and drawings in the mobile app screens. | Required in your app |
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

## Photographs

The photographs in the previews are from Unsplash and are free to use under the Unsplash licence. They were fetched through Lorem Picsum, resized, and are demo content only: nothing you install includes a photograph.

| Photograph | By | Source |
| --- | --- | --- |
| Pine forest above a blue coast | Paul Jarvis | [Unsplash](https://unsplash.com/photos/6J--NXulQCs) |
| A thin waterfall above grey boulders | Paul Jarvis | [Unsplash](https://unsplash.com/photos/NYDo21ssGao) |
| A calm blue bay with driftwood on the shore | Paul Jarvis | [Unsplash](https://unsplash.com/photos/gkT4FfgHO5o) |
| A rocky ridge with snowy peaks behind | Go Wild | [Unsplash](https://unsplash.com/photos/V0yAek6BgGk) |
| A green peak under white clouds | Nicholas Swanson | [Unsplash](https://unsplash.com/photos/d19by2PLaPc) |
| Hills in golden evening haze | Daniel Genser | [Unsplash](https://unsplash.com/photos/PzPbh-faPgU) |
| An orange sunset over a green field | Kenneth Thewissen | [Unsplash](https://unsplash.com/photos/D76DklsG-5U) |
| A small red boat on teal water | Anton Sulsky | [Unsplash](https://unsplash.com/photos/fj0tFloTPGQ) |
| Dark green leaves and buds | John French | [Unsplash](https://unsplash.com/photos/SNW4DWZEy8I) |
| Cloud drifting over a forested slope | Roland Batke-Mutschler | [Unsplash](https://unsplash.com/photos/SmhN4FejPFs) |
| A dark forest mirrored in a misty lake | Samuel Rohl | [Unsplash](https://unsplash.com/photos/WvlS1yWAu8c) |
| Pines heavy with snow | Gabriel Santiago | [Unsplash](https://unsplash.com/photos/pTgTMVxQE_k) |
| A wooden dock on a green mountain lake | Ales Krivec | [Unsplash](https://unsplash.com/photos/DgtRKZOOE0w) |
| A sea cliff in low sun | Artur Pokusin | [Unsplash](https://unsplash.com/photos/0nv-h04oPhM) |
| A turquoise lake between mountains | Tanvi Malik | [Unsplash](https://unsplash.com/photos/OeC1wIsKNpk) |
| A dark peak showing through white cloud | Paula Vermeulen | [Unsplash](https://unsplash.com/photos/_f2m3mEkaaU) |
| Two people paddling a canoe on green water | Matthew Clark | [Unsplash](https://unsplash.com/photos/_IMinUHfUs0) |
| Fog lying over a forest | Dustin Scarpitti | [Unsplash](https://unsplash.com/photos/gR_zHJqbtzo) |
| Old rails running into a green forest | Antoine Beauvillain | [Unsplash](https://unsplash.com/photos/0Kw44ElHN3A) |
| Surf breaking on dark rocks | Paulo Simões Mendes | [Unsplash](https://unsplash.com/photos/hrcRtexM7M0) |
| A fjord seen from a high ledge | Jeff Sheldon | [Unsplash](https://unsplash.com/photos/oOFrXiz8-0A) |
| A wide waterfall over a green cliff | Jeff Sheldon | [Unsplash](https://unsplash.com/photos/SdSc4sWVMRU) |
| An orange dune under a blue sky | Luca Zanon | [Unsplash](https://unsplash.com/photos/aViOQZzikVs) |
| A suspension bridge and a skyline at night, in black and white | Oleg Chursin | [Unsplash](https://unsplash.com/photos/IoCWq07GaG4) |
| White houses and windmills on a hillside | Margaret Barley | [Unsplash](https://unsplash.com/photos/Qo51KwK1dKg) |
| A street lit orange by the setting sun | Loudge | [Unsplash](https://unsplash.com/photos/VfIYjO8P_24) |
| A station platform at sunset | Charles Forerunner | [Unsplash](https://unsplash.com/photos/gapYVvUg1M8) |
| City towers seen from above | Philipp Henzler | [Unsplash](https://unsplash.com/photos/dgE3lWVyDh8) |
| A red suspension bridge in haze | Lucas Theis | [Unsplash](https://unsplash.com/photos/MO-30jajbrM) |
| Tall pointed arches in warm light | Jeff Sheldon | [Unsplash](https://unsplash.com/photos/u3gES0SUsnI) |
| A wooden pier running out to sea | Christian Holzinger | [Unsplash](https://unsplash.com/photos/lqQlmcPt9Qg) |
| An open book on a wooden table | Alejandro Escamilla | [Unsplash](https://unsplash.com/photos/cZhUxIQjILg) |
| A cup of coffee on a red table | Justin Leibow | [Unsplash](https://unsplash.com/photos/ZJsseAxEcqM) |
| A bunch of dark grapes on the vine | Jassy Onyae | [Unsplash](https://unsplash.com/photos/1gBUXhf0PtA) |
| Raspberries on a white ledge | Ben Moore | [Unsplash](https://unsplash.com/photos/pJILiyPdrXI) |
| Roasted coffee beans | Daniel Ruswick | [Unsplash](https://unsplash.com/photos/MHM_al3KqIQ) |
| A latte on a wooden counter | Carli Jean | [Unsplash](https://unsplash.com/photos/UWRqlJcDCXA) |
| A bowl of salad on a wooden board | Monstruo Estudio | [Unsplash](https://unsplash.com/photos/lQy6mHZ7fYk) |
| A bowl of cereal with strawberries | Jeffrey Deng | [Unsplash](https://unsplash.com/photos/h6t2dbYgDuc) |
| A black typewriter | Florian Klauer | [Unsplash](https://unsplash.com/photos/mk7D-4UCfmg) |
| The arm of a record turntable | Luke Chesser | [Unsplash](https://unsplash.com/photos/pFqrYbhIAXs) |
| Succulents in a glass bowl | Jeff Sheldon | [Unsplash](https://unsplash.com/photos/rDLBArZUl1c) |
| Coloured lights out of focus | Sebastian Muller | [Unsplash](https://unsplash.com/photos/VLdaxYyXJvw) |
