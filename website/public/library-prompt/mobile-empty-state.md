Build a React Native mobile app screen called `EmptyState`: "Empty state".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-empty-state.json
```

It writes `components/mobile/empty-state.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A first-use screen inside an app shell with a title header and a bottom tab bar: a drawn picture, a heading, one sentence, a main button and a second link. Props choose the icon, the words and the actions.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `EmptyState`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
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

Defaults, when a prop is left out:

- `EmptyState`: `screenTitle = "Trips"`, `icon = "compass"`, `heading = "No trips yet"`, `body = "Plan your first trip and its days, places and tickets will be kept here."`, `actionLabel = "Plan a trip"`, `linkLabel = "Import a booking from email"`, `tabs = TABS`, `activeTab = "trips"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<EmptyState {...PAGES[tab]} activeTab={tab} onTabPress={setTab} onAction={…} />
```

## Screen readers and touch

The title and the heading are headings, the picture is hidden from screen readers, and the tabs are tabs that say which one is open. The button, the link and each tab are at least 44 points tall.

## Done when

- The file exports `EmptyState` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
