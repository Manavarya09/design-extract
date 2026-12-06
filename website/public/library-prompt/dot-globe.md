Build a React animated effect called `DotGlobe`: "Dot globe".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A turning globe drawn in dots: land breathes in a two-colour gradient, the far side shows through, pins pulse, and a drag spins it.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A turning globe made of dots. Land is drawn as bright dots that breathe, sea as a faint lattice; the colour runs from one accent to the other across the face, the far side shows through, and pins pulse where you place them. Drag it to spin it.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DotGlobePin = { lat: number; lon: number }

export type DotGlobeProps = {
  /** Rows of dots from pole to pole. More is finer. */
  density?: number
  /** Turns per minute. 0 holds it still. */
  speed?: number
  /** How far the axis leans toward you, in degrees. */
  tilt?: number
  /** Dot size, as a share of the gap between rows. */
  dotSize?: number
  /** How much the land dots breathe, 0 to 1. */
  pulse?: number
  /** Share of the surface that is land, 0 to 1. */
  land?: number
  /** Colour of the dots on the left of the face. Any CSS colour. */
  color?: string
  /** Colour of the dots on the right of the face, and of the pins. */
  colorTo?: string
  /** Show the pins. */
  showPins?: boolean
  /** Where the pins sit, in degrees of latitude and longitude. */
  pins?: DotGlobePin[]
  /** Changes the shape of the land. */
  seed?: number
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `speed` (Turns a minute): a number from 0 to 8 in steps of 0.5. Default 2.
- `density` (Rows of dots): a number from 24 to 72 in steps of 2. Default 46.
- `dotSize` (Dot size): a number from 0.2 to 0.9 in steps of 0.05. Default 0.5.
- `land` (Share of land): a number from 0.15 to 0.8 in steps of 0.05. Default 0.4.
- `tilt` (Lean, degrees): a number from -30 to 40 in steps of 1. Default 18.
- `showPins` (Pins): true or false. Default true.
- `color` (First colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The globe is decoration and is hidden from screen readers, so say in text what it stands for. Nothing in it takes focus. With reduced motion it is drawn once, still, and does not answer a drag.

## Done when

- The file exports `DotGlobe` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
