Build a React animated effect called `SilkFold`: "Silk fold".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A shader background of two-tone satin lying in broad diagonal folds: lit ridges, dark valleys, a bright line along each fold and a slow ripple along the cloth.

## How it works

A sheet of two-tone satin lying in broad diagonal folds under a soft light: lit ridges, dark valleys and a narrow bright line along each fold, with a slow ripple travelling along the cloth and fine threads when grain is up. Falls back to still CSS bands without WebGL.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SilkFoldProps = {
  /** How fast the ripple travels along the folds. 1 is slow. */
  speed?: number
  /** How many folds cross the sheet. */
  folds?: number
  /** Direction the folds run, in degrees from level. */
  angle?: number
  /** Strength of the bright line along each fold, 0 to 1. */
  sheen?: number
  /** How deep the folds look: contrast between ridge and valley, 0 to 1. */
  depth?: number
  /** Colour of one side of the sheet. Any CSS colour. */
  color?: string
  /** Colour the sheet runs to, and the colour it turns where it faces the light. */
  secondColor?: string
  /** Fine thread texture, 0 to 1. A little also stops banding. */
  grain?: number
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `folds` (Folds): a number from 1 to 8 in steps of 0.5. Default 3.
- `angle` (Angle, degrees): a number from -90 to 90 in steps of 1. Default 28.
- `sheen` (Sheen): a number from 0 to 1 in steps of 0.05. Default 0.7.
- `depth` (Depth): a number from 0 to 1 in steps of 0.05. Default 0.7.
- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `color` (First colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it, so set text on a panel. With reduced motion one still picture of the cloth is drawn. Without WebGL it shows still bands in the same colours.

## Done when

- The file exports `SilkFold` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
