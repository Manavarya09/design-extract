Build a React animated effect called `PartingHeadline`: "Parting headline".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A pinned headline split around a slim lit window; scrolling widens the window to the full screen and pushes each half of every line off its edge.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A pinned headline with a slim lit window standing in the middle of it. As the page scrolls the window widens to the full screen and each half of every line rides its edge outwards and off the stage. The picture in the window is drawn in code from the theme, or you pass your own.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PartingHeadlineProps = {
  /** The headline. "/" starts a new line and "|" marks where a line parts; without one it parts at the middle space. */
  text?: string
  /** How long it stays pinned, in screens of scrolling. */
  length?: number
  /** Size of the letters, as a percentage of the stage width. Long lines shrink to fit. */
  size?: number
  /** Width of the window at the start, as a percentage of the stage. */
  stripWidth?: number
  /** Height of the window at the start, as a percentage of the stage. */
  stripHeight?: number
  /** How far the picture is zoomed in at the start. 1 is no zoom. */
  zoom?: number
  /** First colour of the drawn picture, and of the glow on the letters. */
  accent?: string
  /** Second colour of the drawn picture. */
  glow?: string
  /** Your own picture for the window, in place of the drawn one. It fills the stage. */
  panel?: React.ReactNode
  /** The element the readable headline is written as. */
  as?: "h1" | "h2" | "h3" | "p"
  className?: string
  /** Shown at the foot of the stage once the window has opened. */
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `text` (Headline ( / new line, | parting point)): text. Default "Fewer|gaps/Fuller|days".
- `size` (Letter size, % of width): a number from 6 to 18 in steps of 1. Default 15.
- `stripWidth` (Starting width, %): a number from 2 to 30 in steps of 1. Default 9.
- `stripHeight` (Starting height, %): a number from 20 to 90 in steps of 2. Default 46.
- `zoom` (Starting zoom): a number from 1 to 1.6 in steps of 0.05. Default 1.25.
- `accent` (First colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `glow` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The headline is read once, from a hidden heading; the moving letters and the drawn picture are hidden from screen readers. What you pass as the caption is ordinary content and shows itself when a control in it takes focus. With reduced motion nothing pins or moves: the headline stays whole around the strip, with the caption showing.

## Done when

- The file exports `PartingHeadline` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
