Build a React animated effect called `CoupledCoils`: "Coupled coils".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Two spiral coils in perspective with loops of field running through both, sparks riding the loops, and an upper coil that follows the pointer and brightens as it picks up power.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. Two flat spiral coils seen from above and to one side, one over the other, with loops of field passing through both. Dashes run along the loops, bright sparks ride them from the lower coil to the upper one, current runs round each winding, brighter on the upper coil as it picks the field up. The upper coil follows the pointer sideways; the further off-centre it goes, the weaker the link. Drawn on a 2D canvas with its own small projection.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CoupledCoilsProps = {
  /** How fast the field and the current move. 1 is a calm default. */
  speed?: number
  /** How many directions the loops of field leave in. Three loops each. */
  lines?: number
  /** Turns of wire in each coil. */
  turns?: number
  /** Distance between the coils, as a share of their radius. */
  gap?: number
  /** How much you look down on the coils: 0 is edge-on, 1 is from above. */
  tilt?: number
  /** How far the upper coil wanders when nobody is pointing. 0 keeps it still. */
  drift?: number
  /** Colour of the lower coil and the field near it. Any CSS colour. */
  color?: string
  /** Colour of the upper coil and the field near it. */
  accentColor?: string
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `lines` (Field directions): a number from 4 to 18 in steps of 1. Default 10.
- `turns` (Turns of wire): a number from 2 to 9 in steps of 1. Default 5.
- `gap` (Gap between coils): a number from 0.3 to 1.2 in steps of 0.05. Default 0.7.
- `tilt` (View from above): a number from 0.1 to 0.8 in steps of 0.02. Default 0.34.
- `drift` (Idle wander): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `color` (Lower coil): a CSS colour, by default a theme variable. Default "var(--primary)".
- `accentColor` (Upper coil): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion the coils and field are drawn once and do not follow the pointer.

## Done when

- The file exports `CoupledCoils` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
