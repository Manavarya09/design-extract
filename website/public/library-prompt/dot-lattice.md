Build a React animated effect called `DotLattice`: "Dot lattice".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A background of evenly spaced dots that swell, take the accent colour and lean away where the pointer is, with a slow swell when it is not.

## How it works

A background of evenly spaced dots. Near the pointer they swell, take the accent colour and lean away from it; a slow swell crosses the field when nothing is pointing at it.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DotLatticeProps = {
  /** Distance between dots, in pixels. */
  gap?: number
  /** Dot size at rest, in pixels. */
  size?: number
  /** How far the pointer reaches, in pixels. */
  reach?: number
  /** How far a dot leans away from the pointer, in pixels. */
  push?: number
  /** The idle swell: 0 turns it off. */
  drift?: number
  /** Colour of the dots at rest. Any CSS colour. */
  color?: string
  /** Colour the dots take near the pointer. */
  activeColor?: string
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `gap` (Spacing, px): a number from 12 to 48 in steps of 1. Default 22.
- `size` (Dot size, px): a number from 1 to 5 in steps of 0.2. Default 1.6.
- `reach` (Pointer reach, px): a number from 40 to 320 in steps of 10. Default 140.
- `push` (Lean, px): a number from 0 to 30 in steps of 1. Default 10.
- `drift` (Idle swell): a number from 0 to 3 in steps of 0.1. Default 1.
- `color` (Dot colour): a CSS colour, by default a theme variable. Default "var(--input)".
- `activeColor` (Colour near the pointer): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion the dots are drawn once and do not follow the pointer.

## Done when

- The file exports `DotLattice` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
