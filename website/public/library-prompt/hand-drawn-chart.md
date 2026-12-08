Build a React animated effect called `HandDrawnChart`: "Hand-drawn chart".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/hand-drawn-chart.json
```

It writes `components/effects/hand-drawn-chart.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A line chart that looks inked by hand: the line draws itself over a hatched fill, trembling like frame-by-frame animation, with a lit dot and running figure.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A line chart that reads as ink on paper. The line draws itself from left to right over a hatched fill, a dot rides its end with the running figure, and the whole drawing is roughened by a noise filter whose pattern changes a few times a second, so the line trembles like a drawing made frame by frame.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `HandDrawnChart`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HandDrawnChartProps = {
  /** The values to plot, left to right. Left out, a sample series is drawn from `shape`. */
  data?: number[]
  /** Which built-in sample series to draw when `data` is left out. */
  shape?: number
  /** Seconds the line takes to draw itself. */
  duration?: number
  /** How far the ink strays from a clean line, in drawing units. 0 is a clean line. */
  roughness?: number
  /** How many times a second the roughness changes. 0 holds it still. */
  boil?: number
  /** Width of the line. */
  thickness?: number
  /** What sits under the line. */
  fill?: "hatch" | "wash" | "none"
  /** Colour of the line and the figure. Any CSS colour. */
  color?: string
  /** Colour of the fill under the line. Any CSS colour. */
  fillColor?: string
  /** Colour of the dot at the end of the line. Any CSS colour. */
  dotColor?: string
  /** Draw it again after a pause. Off, it draws once and stays. */
  loop?: boolean
  /** Show the running figure beside the dot. */
  showValue?: boolean
  /** Text placed straight after the figure, for example "%". */
  unit?: string
  /** What a screen reader is told the picture is. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `HandDrawnChart`: `shape = 3`, `duration = 5`, `roughness = 5`, `boil = 7`, `thickness = 4`, `fill = "hatch"`, `color = "var(--foreground)"`, `fillColor = "var(--primary)"`, `dotColor = "var(--ring)"`, `loop = true`, `showValue = true`, `unit = ""`, `label = "Line chart, drawn by hand, rising over the period"`

## Settings

Each of these is a prop, with this range and default:

- `shape` (Sample data): a number from 1 to 9 in steps of 1. Default 3.
- `duration` (Drawing time, seconds): a number from 1 to 12 in steps of 0.5. Default 5.
- `roughness` (Roughness): a number from 0 to 14 in steps of 1. Default 5.
- `boil` (Tremble, changes a second): a number from 0 to 16 in steps of 1. Default 7.
- `thickness` (Line width): a number from 2 to 8 in steps of 0.5. Default 4.
- `fill` (Under the line): one of "hatch", "wash", "none". Default "hatch".
- `fillColor` (Fill colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HandDrawnChart {...props} className="w-full max-w-[46rem]" />
<HandDrawnChart {...props} className="mt-6" label="Online bookings a week over 26 weeks, rising with one dip" />
```

## Keyboard and screen readers

Screen readers get one image with the label you give it; the drawing itself is hidden from them and nothing takes focus. With reduced motion the finished chart is shown at once and the ink holds still.

## Done when

- The file exports `HandDrawnChart` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
