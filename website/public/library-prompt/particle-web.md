Build a React animated effect called `ParticleWeb`: "Particle web".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Glowing points drifting at three depths, joined by thin lines when they come close, in two colours, with the pointer as one more node that draws lines to itself.

## How it works

Glowing points drift slowly at three depths and thin lines join the ones that come close, fading with distance; a few points and their lines take a second colour. The pointer is one more node: lines reach out to it, and it gently pulls the points in or pushes them away.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ParticleWebProps = {
  /** Points for every 10,000 square pixels. The total is capped at 320. */
  density?: number
  /** How fast the points drift. */
  speed?: number
  /** Points closer than this are joined, in pixels. */
  linkDistance?: number
  /** Point size, in pixels. */
  pointSize?: number
  /** Colour of the lines between points. Any CSS colour. */
  lineColor?: string
  /** Colour of the points, and of the lines to the pointer. */
  pointColor?: string
  /** Colour of about one point in five, and of the lines that touch it. */
  secondColor?: string
  /** What the pointer does to the points near it. */
  pointer?: "attract" | "repel" | "none"
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `density` (Density): a number from 0.4 to 4 in steps of 0.1. Default 2.4.
- `linkDistance` (Link distance, px): a number from 50 to 220 in steps of 5. Default 140.
- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `pointer` (Pointer): one of "attract", "repel", "none". Default "attract".
- `pointSize` (Point size, px): a number from 1 to 6 in steps of 0.2. Default 3.
- `lineColor` (Line colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. Nothing depends on the pointer. With reduced motion the points and lines are drawn once, still, and do not answer the pointer.

## Done when

- The file exports `ParticleWeb` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
