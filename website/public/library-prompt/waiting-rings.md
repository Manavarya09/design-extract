Build a React animated effect called `WaitingRings`: "Waiting rings".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A waiting state for holding a phone near a reader: four rings spread in turn from a floating mark over a soft glow, then settle as a row of dots fills one by one.

## How it works

Written for this library by the designlang author; no third-party code. designlang effects: Waiting rings. Reworked from one of our own apps. A "hold it near the reader" waiting state. Four rings leave a centre mark one after the other and fade as they spread, the mark floats a little and a soft glow breathes behind it. When the state turns to done the rings slow into four still circles, the mark shows a tick and a row of dots fills in one at a time.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WaitingRingsProps = {
  /** What it shows: still waiting, or finished. */
  state?: "waiting" | "done"
  /** Width of the rings, in pixels. It never grows wider than its box. */
  size?: number
  /** Seconds one ring takes to travel from the mark to the edge. */
  speed?: number
  /** How many dots sit in the row under the rings. 0 leaves the row out. */
  dots?: number
  /** How many of those dots fill when the state is done. */
  filled?: number
  /** Show the soft light behind the mark. */
  glow?: boolean
  /** Colour of the rings and the empty dots. Any CSS colour. */
  color?: string
  /** Colour of the mark, the light and the filled dots. */
  accent?: string
  /** Read to screen readers while waiting. */
  label?: string
  /** Read to screen readers when done. */
  doneLabel?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `speed` (One ring's journey, seconds): a number from 0.8 to 5 in steps of 0.1. Default 2.4.
- `size` (Width, px): a number from 160 to 360 in steps of 10. Default 260.
- `dots` (Dots in the row): a number from 0 to 10 in steps of 1. Default 6.
- `filled` (Dots filled when done): a number from 0 to 10 in steps of 1. Default 4.
- `glow` (Light behind the mark): true or false. Default true.
- `color` (Ring colour): a CSS colour, by default a theme variable. Default "var(--foreground)".
- `accent` (Mark colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The drawing is hidden from screen readers; a status line says it is waiting and then that it is done, in words you set. The component has nothing to operate, and the button in the demo that changes the state is a real button. With reduced motion nothing moves: the rings stand still as four circles, and a change of state shows the tick and the filled dots at once.

## Done when

- The file exports `WaitingRings` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
