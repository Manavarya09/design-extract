Build a React animated effect called `ExpandingList`: "Expanding list".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A row of panels where one is open and the rest are narrow strips; choosing a strip grows it as the open one shrinks, and it becomes a stack on narrow screens.

## How it works

A row of panels: one is open and wide, the rest are narrow strips with an icon and a turned label. Choosing a strip makes it grow while the open one shrinks, and their contents cross-fade without the text reflowing. In a narrow container the row becomes a stack that opens downward.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ExpandingListItem = {
  /** Short name, shown on the strip. */
  label: string
  /** Heading of the open panel. */
  title: string
  /** A sentence or two under the heading. */
  text: string
  /** A small picture for the strip, usually an SVG that fills its box. */
  icon?: React.ReactNode
  /** A larger picture for the open panel. */
  art?: React.ReactNode
  /** Where the open panel's link goes. Without it there is no link. */
  href?: string
  linkLabel?: string
}

export type ExpandingListProps = {
  items?: ExpandingListItem[]
  /** Which panel is open at the start, counting from 0. */
  defaultOpen?: number
  /** Seconds a panel takes to open. */
  duration?: number
  /** What opens a panel: a click (or Enter and Space), or also resting the pointer on it. */
  openOn?: "click" | "hover"
  /** Width of a closed strip, in pixels. */
  collapsedSize?: number
  /** Height of the row, in pixels. In the stacked layout it is the height of the open panel. */
  height?: number
  /** Space between panels, in pixels. */
  gap?: number
  /** Open the panels in turn by itself, while nobody is using it. */
  autoplay?: boolean
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `defaultOpen` (Open panel): one of 0, 1, 2, 3. Default 0.
- `openOn` (Opens on): one of "click", "hover". Default "click".
- `duration` (Duration, seconds): a number from 0.2 to 1.6 in steps of 0.05. Default 0.65.
- `collapsedSize` (Closed strip, px): a number from 48 to 120 in steps of 4. Default 76.
- `height` (Height, px): a number from 320 to 520 in steps of 10. Default 380.
- `gap` (Gap, px): a number from 0 to 20 in steps of 1. Default 8.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Each panel's header is a button with aria-expanded that controls a labelled region; closed regions are inert. Tab reaches the headers and the open panel's link, the arrow keys, Home and End move between headers, and Enter or Space opens one. With reduced motion panels switch at once.

## Done when

- The file exports `ExpandingList` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
