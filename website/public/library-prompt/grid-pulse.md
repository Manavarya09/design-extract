Build a React animated effect called `GridPulse`: "Grid pulse".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/grid-pulse.json
```

It writes `components/effects/grid-pulse.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A fine grid with glowing pulses in two colours running along its lines and turning corners, crossings that spark and cells that flash as they pass.

## How it works

A fine grid with pulses of light that run along its lines, now and then turning a corner at a crossing. Each pulse is a bright head with a glowing tail in one of two colours; crossings spark and cells flash as it passes, and the cell under the pointer lights softly and fades behind it.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `GridPulse`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type GridPulseProps = {
  /** Size of one grid cell, in pixels. */
  cell?: number
  /** How many pulses are travelling at once. */
  pulses?: number
  /** How fast the pulses travel. 1 is about 240 pixels a second. */
  speed?: number
  /** Colour of the grid lines. Any CSS colour. */
  lineColor?: string
  /** Colour of the pulses and of the cells they light. */
  pulseColor?: string
  /** Colour of every third pulse. */
  secondColor?: string
  /** Fade the grid out toward the edges. */
  fade?: boolean
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `GridPulse`: `cell = 40`, `pulses = 14`, `speed = 1`, `lineColor = "var(--input)"`, `pulseColor = "var(--primary)"`, `secondColor = "var(--ring)"`, `fade = true`

## Settings

Each of these is a prop, with this range and default:

- `cell` (Cell size, px): a number from 20 to 96 in steps of 2. Default 40.
- `pulses` (Pulses): a number from 0 to 24 in steps of 1. Default 14.
- `speed` (Pulse speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `pulseColor` (Pulse colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second pulse colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `lineColor` (Line colour): a CSS colour, by default a theme variable. Default "var(--input)".
- `fade` (Fade at the edges): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<GridPulse {...props} />
<GridPulse {...props} className="grid place-items-center px-6 py-16">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. Nothing depends on the pointer. With reduced motion the grid is drawn once with its pulses stopped where they are.

## Done when

- The file exports `GridPulse` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
