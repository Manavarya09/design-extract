Build a React animated effect called `LeaningCard`: "Leaning card".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/leaning-card.json
```

It writes `components/effects/leaning-card.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card that leans in 3D under the pointer, with layers that lift off its surface, a band of sheen and a shadow that shifts, then springs back level.

## How it works

A card that leans in 3D under the pointer, as if pressed where the pointer is, on a spring that brings it back level afterwards. Children marked data-depth="0.2" to "1" lift off the surface by that share of the depth, a band of sheen crosses the surface away from the pointer, and the shadow shifts with the lean. Until it is first touched it sways very slowly.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `LeaningCard`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LeaningCardProps = {
  /** The most it leans, in degrees. */
  tilt?: number
  /** Distance of the viewer, in pixels. Smaller is more dramatic. */
  perspective?: number
  /** Size under the pointer: 1 is no change, 1.05 is five per cent larger. */
  lift?: number
  /** Strength of the band of sheen, from 0 to 1. */
  sheen?: number
  /** How far a child with data-depth="1" lifts off the surface, in pixels. */
  depth?: number
  /** Lean the other way: the side under the pointer rises instead of dipping. */
  reverse?: boolean
  /** Sway slowly until the pointer first touches it. */
  sway?: boolean
  /** Colour of the sheen; its bright middle is the theme's second accent. */
  sheenColor?: string
  /** Classes for the card itself: its fill, border, corners and padding. */
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `LeaningCard`: `tilt = 10`, `perspective = 900`, `lift = 1.03`, `sheen = 0.5`, `depth = 24`, `reverse = false`, `sway = true`, `sheenColor = "var(--primary)"`

## Settings

Each of these is a prop, with this range and default:

- `tilt` (Lean, degrees): a number from 2 to 25 in steps of 1. Default 10.
- `depth` (Layer depth, px): a number from 0 to 60 in steps of 2. Default 24.
- `perspective` (Viewer distance, px): a number from 400 to 2000 in steps of 50. Default 900.
- `lift` (Size under the pointer): a number from 1 to 1.1 in steps of 0.01. Default 1.03.
- `sheen` (Sheen): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `reverse` (Lean the other way): true or false. Default false.
- `sway` (Sway when idle): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LeaningCard {...props} className={…} >
```

## Keyboard and screen readers

The lean is decoration: the content is ordinary content, read in order, and buttons inside are reached by Tab and keep their focus rings. Nothing needs a pointer. With reduced motion the card lies flat and does not follow the pointer or sway.

## Done when

- The file exports `LeaningCard` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
