Build a React animated effect called `CounterScrollColumns`: "Counter-scroll columns".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A pinned section of tall picture cards in columns that travel in opposite directions as you scroll, with a caption held in the middle.

## How it works

A section that pins while you scroll through it. Its tall cards sit in two or three columns, and neighbouring columns travel in opposite directions in step with the scrolling: the first up, the next down. A card grows very slightly as it passes the middle, and a caption stays pinned over the middle or at the side. The cards are one list in reading order. With reduced motion, or when there is nothing to travel, it is a plain grid.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CounterScrollColumnsProps = {
  /** Number of columns, 2 or 3. Three become two on a narrow screen. */
  columns?: 2 | 3
  /** How far you scroll while the section stays pinned, in pixels. Each column covers its whole length in that distance. */
  travel?: number
  /** Space between cards, in pixels. */
  gap?: number
  /** Width of a card divided by its height. 0.75 is three wide by four tall. */
  aspect?: number
  /** Size of a card as it passes the middle. 1 leaves every card the same size. */
  centreScale?: number
  /** Where the caption is pinned. */
  captionAt?: "centre" | "side"
  /** The caption: a heading, a line, a link. */
  caption?: React.ReactNode
  className?: string
  /** The cards. Each child is one card; they fill the rows from left to right. */
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `columns` (Columns): one of 2, 3. Default 3.
- `travel` (Scroll while pinned, px): a number from 200 to 1600 in steps of 50. Default 800.
- `gap` (Gap, px): a number from 4 to 48 in steps of 2. Default 20.
- `aspect` (Card shape, width over height): a number from 0.5 to 1.2 in steps of 0.05. Default 0.75.
- `centreScale` (Size at the middle): a number from 1 to 1.2 in steps of 0.01. Default 1.05.
- `captionAt` (Caption): one of "centre", "side". Default "centre".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The cards are one list in reading order, so screen readers and the Tab key go through them row by row; tabbing to a card scrolls it into the middle. With reduced motion nothing pins or moves: the caption sits above a plain grid.

## Done when

- The file exports `CounterScrollColumns` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
