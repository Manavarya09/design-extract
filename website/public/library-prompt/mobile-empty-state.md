Build a React Native mobile app screen called `EmptyState`: "Empty state".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A first-use screen inside an app shell with a title header and a bottom tab bar: a drawn picture, a heading, one sentence, a main button and a second link. Props choose the icon, the words and the actions.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type EmptyStateTab = { id: string; label: string; icon: IconName }

export type EmptyStateProps = {
  /** The large title in the header: the name of the tab that is open. */
  screenTitle?: string
  /** The icon drawn on the front card of the picture. */
  icon?: IconName
  heading?: string
  /** One sentence saying what will appear here and how to start. */
  body?: string
  actionLabel?: string
  onAction?: () => void
  /** The quieter second way in. Leave out to hide the link. */
  linkLabel?: string
  onLink?: () => void
  tabs?: EmptyStateTab[]
  /** The id of the tab that is open. */
  activeTab?: string
  onTabPress?: (id: string) => void
}
```

## Screen readers and touch

The title and the heading are headings, the picture is hidden from screen readers, and the tabs are tabs that say which one is open. The button, the link and each tab are at least 44 points tall.

## Done when

- The file exports `EmptyState` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
