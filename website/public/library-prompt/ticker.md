Build a React animated effect called `Ticker`: "Ticker".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A band of items that moves sideways without end, eases to a stop under the pointer, and can be dragged or flicked. Two rows move opposite ways.

## How it works

A band of items that moves sideways without end. It measures its items and repeats them until the width is full, eases to a stop under the pointer or when something inside has focus, and can be dragged and flicked. With two rows the items are shared between them and the rows move opposite ways.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TickerProps = {
  /** Speed, in pixels a second. */
  speed?: number
  /** Which way the first row moves. */
  direction?: "left" | "right"
  /** Space between items, in pixels. */
  gap?: number
  /** Ease to a stop while the pointer is over it. It always stops while something inside has focus. */
  pauseOnHover?: boolean
  /** Let the band be dragged and flicked with the pointer. */
  draggable?: boolean
  /** Fade the band out at both edges. */
  fade?: boolean
  /** One row, or two that share the items and move opposite ways. */
  rows?: number
  /** Drawn after every item, for example a small mark. Hidden from screen readers. */
  separator?: React.ReactNode
  /** A name for the list, read by screen readers. */
  label?: string
  className?: string
  /** The items. Each child becomes one list item. */
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed, px a second): a number from 0 to 240 in steps of 5. Default 50.
- `direction` (Direction): one of "left", "right". Default "left".
- `rows` (Rows): a number from 1 to 2 in steps of 1. Default 2.
- `gap` (Space between items, px): a number from 8 to 80 in steps of 2. Default 28.
- `fade` (Fade at the edges): true or false. Default true.
- `pauseOnHover` (Stop under the pointer): true or false. Default true.
- `draggable` (Can be dragged): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Each row is a real list read once; the repeated copies are hidden from screen readers and cannot take focus. It stops while anything inside has keyboard focus and brings a focused item into view. With reduced motion it does not move: every item is shown once in a centred row that wraps.

## Done when

- The file exports `Ticker` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
