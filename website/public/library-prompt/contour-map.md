Build a React animated effect called `ContourMap`: "Contour map".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/contour-map.json
```

It writes `components/effects/contour-map.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Map contours over a slowly shifting landscape, every fifth line heavier and in a second colour, with a small hill rising under the pointer.

## How it works

Contour lines like those on a walking map: the level lines of a smooth, slowly changing height field, drawn by a shader so they stay sharp. Every fifth line is heavier and takes the second colour, the high ground is tinted, and the pointer raises a small hill.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ContourMap`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ContourMapProps = {
  /** How many contour lines span the field's height range. */
  levels?: number
  /** Size of the hills and valleys, in pixels. */
  scale?: number
  /** How fast the land shifts: 0 holds it still. */
  speed?: number
  /** Line thickness, in pixels. Index lines are drawn heavier. */
  thickness?: number
  /** Strength of the lines and tint, 0 to 1. Lower it behind long text. */
  intensity?: number
  /** Whether the pointer raises a hill. */
  hill?: boolean
  /** Colour of the ordinary lines and the tint on high ground. Any CSS colour. */
  color?: string
  /** Colour of every fifth, heavier line. */
  indexColor?: string
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `ContourMap`: `levels = 12`, `scale = 260`, `speed = 1`, `thickness = 1.1`, `intensity = 0.8`, `hill = true`, `color = "var(--primary)"`, `indexColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `levels` (Lines): a number from 4 to 28 in steps of 1. Default 12.
- `scale` (Feature size, px): a number from 100 to 600 in steps of 10. Default 260.
- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `hill` (Pointer hill): true or false. Default true.
- `color` (Line colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `indexColor` (Index line colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ContourMap {...rest} className="size-full" />
<ContourMap {...rest} className="grid place-items-center px-6 py-16">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. Nothing needs the keyboard. With reduced motion the map is drawn once and does not shift or follow the pointer; without WebGL it shows still rings drawn in CSS.

## Done when

- The file exports `ContourMap` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
