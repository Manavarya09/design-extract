Build a React animated effect called `PerspectiveMarquee`: "Perspective marquee".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/perspective-marquee.json
```

It writes `components/effects/perspective-marquee.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A "Trusted by teams at" line over rows of customer wordmarks running in opposite directions on a plane tilted back in perspective, fading at the edges.

## How it works

The row under the pointer slows (or stops), and the mark under it lifts and takes the accent. The wordmarks are set type with small drawn marks, never real logos. Screen readers get one plain list of the names; the moving rows, which repeat them, are hidden. With reduced motion the rows stand still.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TIDELINE_CUSTOMERS`, `PerspectiveMarquee`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Wordmark = { name: string; glyph: Glyph; style: string }

export type PerspectiveMarqueeProps = {
  /** The companies, in order. */
  marks?: Wordmark[]
  /** How far the plane leans back, in degrees. */
  tilt?: number
  /** Speed of the rows, in pixels a second. */
  speed?: number
  /** Rows of wordmarks, 2 or 3. */
  rows?: number
  /** Width of the fade at each side, in percent of the width. */
  fade?: number
  /** Stop the row under the pointer instead of only slowing it. */
  pauseOnHover?: boolean
  heading?: string
  note?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `PerspectiveMarquee`: `marks = TIDELINE_CUSTOMERS`, `tilt = 22`, `speed = 45`, `rows = 3`, `fade = 15`, `pauseOnHover = true`, `heading = "Trusted by teams at"`, `note = "2,400 engineering teams run on-call with Tideline."`

## Settings

Each of these is a prop, with this range and default:

- `tilt` (Tilt, degrees): a number from 0 to 45 in steps of 1. Default 22.
- `speed` (Speed, px a second): a number from 10 to 160 in steps of 5. Default 45.
- `rows` (Rows): a number from 2 to 3 in steps of 1. Default 3.
- `fade` (Edge fade, percent): a number from 0 to 35 in steps of 1. Default 15.
- `pauseOnHover` (Stop the row under the pointer): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PerspectiveMarquee {...props} note="" />
<PerspectiveMarquee {...props} />
```

## Keyboard and screen readers

Screen readers get the heading and one plain list of the company names; the moving rows repeat them and are hidden. Nothing in the rows takes focus. The row under the pointer slows or stops. With reduced motion the rows stand still.

## Done when

- The file exports `TIDELINE_CUSTOMERS`, `PerspectiveMarquee` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
