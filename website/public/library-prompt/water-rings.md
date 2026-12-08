Build a React animated effect called `WaterRings`: "Water rings".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/water-rings.json
```

It writes `components/effects/water-rings.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A dark pool where each click or tap drops glowing rings that spread, thin and fade, bending the lines on the floor, with a drop falling on its own when idle.

## How it works

A click or tap drops a set of rings that spread, thin and fade, lit on one side in the second colour; rings from several drops overlap, and the fine lines on the floor of the pool bend as each ring passes over them. Moving the pointer leaves small rings behind it, and when nobody touches it a drop falls on its own every couple of seconds.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `WaterRings`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WaterRingsProps = {
  /** How fast a ring spreads at first, in pixels a second. */
  speed?: number
  /** Rings per drop. */
  rings?: number
  /** How wide the largest ring gets, in pixels. */
  maxRadius?: number
  /** Line width of a new ring, in pixels. It thins as the ring grows. */
  lineWidth?: number
  /** Seconds between drops that fall by themselves. 0 turns them off. */
  ambient?: number
  /** Flattens the rings, as if the surface were seen at an angle: 0 is from above. */
  tilt?: number
  /** Leave small rings behind the moving pointer. */
  trail?: boolean
  /** Fine lines on the floor of the pool, which the rings bend: 0 to 1. */
  floor?: number
  /** Colour of the rings. Any CSS colour. */
  color?: string
  /** Colour of the lit side of each ring. */
  lightColor?: string
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `WaterRings`: `speed = 140`, `rings = 4`, `maxRadius = 280`, `lineWidth = 2.4`, `ambient = 0.7`, `tilt = 0.4`, `trail = true`, `floor = 0.5`, `color = "var(--primary)"`, `lightColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `speed` (Ring speed, px a second): a number from 40 to 400 in steps of 10. Default 140.
- `rings` (Rings per drop): a number from 1 to 6 in steps of 1. Default 4.
- `maxRadius` (Largest ring, px): a number from 60 to 420 in steps of 10. Default 280.
- `ambient` (Idle drop every, seconds (0 is off)): a number from 0 to 6 in steps of 0.1. Default 0.7.
- `tilt` (Tilt): a number from 0 to 0.8 in steps of 0.05. Default 0.4.
- `color` (Ring colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `lightColor` (Lit side colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<WaterRings {...rest} className="size-full" />
<WaterRings {...rest} className="grid items-end px-6 py-14 sm:px-12">
```

## Keyboard and screen readers

The canvas is decoration, hidden from screen readers, and takes no pointer events, so links, fields and buttons on top work as usual by pointer and keyboard. The rings carry no information. With reduced motion a few rings are drawn once and clicks add nothing; without WebGL it shows still rings drawn in CSS.

## Done when

- The file exports `WaterRings` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
