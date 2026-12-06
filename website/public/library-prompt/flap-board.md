Build a React animated effect called `FlapBoard`: "Flap board".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A departure-board row of tiles that flip through the alphabet, top half folding over the next character, and settle left to right on each message in turn.

## How it works

A departure-board row of character tiles. Each tile flips forward through the alphabet, the top half folding down over the next character, until it lands on its letter; tiles settle from left to right. Give it several messages separated by | and it moves from one to the next. Characters take a second colour while they are still flipping.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FlapBoardProps = {
  /** What the board says. Several messages are separated by | and shown in turn. */
  text?: string
  /** Tiles in a row. Longer messages wrap onto more rows, four at most. */
  columns?: number
  /** Flips a second for one tile. */
  flipSpeed?: number
  /** Seconds between one column starting and the next. */
  stagger?: number
  /** Seconds a finished message stays before the next one. */
  hold?: number
  /** Width of a tile in px at most; tiles shrink to fit a narrow container. */
  size?: number
  /** Whether it goes back to the first message after the last. */
  loop?: boolean
  /** Tiles in the text colour with the page colour for the letters. */
  inverted?: boolean
  /** Colour of a character while its tile is still flipping. Any CSS colour. */
  color?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `text` (Messages, separated by |): text. Default "NOW BOOKING|NEXT: 09:40|ROOM 3 FREE|WAITLIST: 2".
- `columns` (Tiles in a row): a number from 6 to 20 in steps of 1. Default 11.
- `flipSpeed` (Flips a second): a number from 6 to 40 in steps of 1. Default 18.
- `stagger` (Delay between columns, seconds): a number from 0 to 0.25 in steps of 0.01. Default 0.07.
- `hold` (Pause on a message, seconds): a number from 0.5 to 6 in steps of 0.1. Default 2.2.
- `size` (Tile width, px at most): a number from 20 to 72 in steps of 2. Default 56.
- `inverted` (Light tiles on dark, or the reverse): true or false. Default false.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Screen readers get the current message as one line, announced politely when it changes; the tiles are hidden from them. Nothing here needs the keyboard. With reduced motion the board shows the first message and does not flip.

## Done when

- The file exports `FlapBoard` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
