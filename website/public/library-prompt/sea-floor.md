Build a React animated effect called `SeaFloor`: "Sea floor".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

An underwater scene for behind a footer: shafts of light, weed swaying on the dunes, fish crossing and bubbles rising, in layers that slide as the pointer moves.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. An underwater scene to sit behind a footer or a closing section: shafts of light from the surface, weed swaying on the dunes, fish crossing at their own depths and bubbles rising. Everything is drawn on a canvas in the theme's colours, in layers that slide past each other as the pointer moves.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SeaFloorProps = {
  /** How fast everything moves. 1 is a calm default. */
  speed?: number
  /** How many fish cross the scene. */
  fish?: number
  /** How many bubbles are rising at once. */
  bubbles?: number
  /** How much weed grows on the floor, from 0 (none) to 1. */
  weed?: number
  /** How far the weed swings. */
  sway?: number
  /** Strength of the shafts of light, from 0 (none) to 1. */
  light?: number
  /** How far the layers slide when the pointer crosses, in pixels. */
  parallax?: number
  /** Colour of the water and the weed. Any CSS colour. */
  color?: string
  /** Colour of the light, the fish and the tips of the weed. */
  accentColor?: string
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `fish` (Fish): a number from 0 to 16 in steps of 1. Default 6.
- `bubbles` (Bubbles): a number from 0 to 80 in steps of 2. Default 26.
- `weed` (Weed): a number from 0 to 1 in steps of 0.05. Default 0.7.
- `sway` (Sway): a number from 0 to 2.5 in steps of 0.1. Default 1.
- `light` (Light from above): a number from 0 to 1 in steps of 0.05. Default 0.7.
- `color` (Water and weed): a CSS colour, by default a theme variable. Default "var(--primary)".
- `accentColor` (Light and fish): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion the scene is drawn once, nothing swims or rises, and it does not follow the pointer.

## Done when

- The file exports `SeaFloor` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
