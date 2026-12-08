Build a React animated effect called `MagnifyingDock`: "Magnifying dock".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/magnifying-dock.json
```

It writes `components/effects/magnifying-dock.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A tray of icon buttons where the icons near the pointer grow from the baseline and the tray widens with them, then springs back.

## How it works

Arrow keys move between the icons, and the focused one grows as if it were pointed at.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `MagnifyingDock`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MagnifyingDockItem = {
  /** The accessible name, also shown above the icon. */
  label: string
  /** The picture: any node, usually an SVG that fills its box. */
  icon: React.ReactNode
  /** With an address the item is a link; without one it is a button. */
  href?: string
  /** Called when the item is chosen. */
  onSelect?: () => void
  /** Marks the item as open, with a dot under it. */
  active?: boolean
}

export type MagnifyingDockProps = {
  /** The items, left to right. */
  items?: MagnifyingDockItem[]
  /** Icon size at rest, in pixels. Made smaller when the container is too narrow. */
  size?: number
  /** Icon size under the pointer, in pixels. */
  maxSize?: number
  /** How far the pointer's pull reaches along the tray, in pixels. */
  reach?: number
  /** Space between icons, in pixels. */
  gap?: number
  /** Spring stiffness: higher follows the pointer more tightly. */
  stiffness?: number
  /** Show each item's label above it when pointed at or focused. */
  labels?: boolean
  /** Sweep the pull back and forth by itself while nobody is pointing at it. */
  autoplay?: boolean
  /** Accessible name of the toolbar. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `MagnifyingDock`: `items = NO_ITEMS`, `size = 48`, `maxSize = 84`, `reach = 150`, `gap = 8`, `stiffness = 260`, `labels = true`, `autoplay = false`, `label = "Shortcuts"`

## Settings

Each of these is a prop, with this range and default:

- `maxSize` (Size under the pointer, px): a number from 48 to 120 in steps of 2. Default 84.
- `size` (Size at rest, px): a number from 32 to 64 in steps of 2. Default 48.
- `reach` (Reach, px): a number from 60 to 320 in steps of 10. Default 150.
- `gap` (Gap, px): a number from 2 to 20 in steps of 1. Default 8.
- `stiffness` (Spring stiffness): a number from 80 to 600 in steps of 20. Default 260.
- `labels` (Labels): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MagnifyingDock label="Harbor shortcuts" {...props} items={items} autoplay labels={false} size={84} maxSize={190} reach={300} gap={14} />
<MagnifyingDock label="Harbor shortcuts" {...props} items={items} />
```

## Keyboard and screen readers

A toolbar of real buttons or links, each with its name; open items say so. One Tab stop, then Left, Right, Home and End move between items, and the focused one grows as if pointed at. With reduced motion nothing grows: items keep ordinary hover and focus styles and labels.

## Done when

- The file exports `MagnifyingDock` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
