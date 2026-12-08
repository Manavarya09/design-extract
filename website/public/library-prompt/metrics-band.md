Build a React animated effect called `MetricsBand`: "Metrics band".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/metrics-band.json
```

It writes `components/effects/metrics-band.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

An inverted band of three or four large figures that count up as it comes on screen, each with a small chart that draws itself, a label and a change chip.

## How it works

When it comes on screen each figure counts up to its value, one shortly after the other, while a small chart beside it draws itself: a line that traces from left to right, or bars that grow from the baseline. The room for every finished figure is held from the start, so nothing shifts while it counts. With reduced motion the final figures and full charts are there from the start.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TIDELINE_METRICS`, `MetricsBand`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Metric = {
  value: number
  decimals?: number
  prefix?: string
  suffix?: string
  label: string
  /** The change, as written in the chip, such as "+38% a year". */
  delta: string
  /** Which way the chip's arrow points. */
  trend?: "up" | "down"
  /** The points of the small chart, oldest first. */
  series: number[]
}

export type MetricsBandProps = {
  /** The figures. The first `count` are shown. */
  metrics?: Metric[]
  /** The band in the text colour (inverted) or in the accent. */
  tone?: "foreground" | "primary"
  /** Seconds each figure takes to count up. */
  duration?: number
  /** The small chart beside each figure. */
  chart?: "line" | "bars"
  /** How many figures, 3 or 4. */
  count?: number
  /** Colour of the charts. Any CSS colour; one that matches the band falls back to the band's text colour. */
  accent?: string
  eyebrow?: string
  heading?: string
  intro?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `MetricsBand`: `metrics = TIDELINE_METRICS`, `tone = "foreground"`, `duration = 2`, `chart = "line"`, `count = 4`, `accent = "var(--primary)"`, `eyebrow = "Tideline in numbers"`, `heading = "Built for the loudest hour of your year."`

## Settings

Each of these is a prop, with this range and default:

- `tone` (Band colour): one of "foreground", "primary". Default "foreground".
- `duration` (Count, seconds): a number from 0.6 to 4 in steps of 0.1. Default 2.
- `chart` (Chart): one of "line", "bars". Default "line".
- `count` (Figures): a number from 3 to 4 in steps of 1. Default 4.
- `accent` (Chart colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MetricsBand {...props} />
```

## Keyboard and screen readers

The figures are a description list: each label with its final value as plain text, while the counting digits and the charts are hidden from screen readers. Nothing shifts while the figures count. With reduced motion the final figures and full charts are shown at once.

## Done when

- The file exports `TIDELINE_METRICS`, `MetricsBand` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
