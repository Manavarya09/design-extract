Build a React UI component called `ChartCard`: "Chart card".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/chart-card.json
```

It writes `components/designlang/chart-card.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card with a title, a period switch, a headline figure, a legend and a chart drawn in SVG and markup from data props: single or grouped bars, a line, or an area, with gridlines, axis labels and a readout of the nearest point.

## How it works

The same numbers are also given as a visually hidden table. The points are one tab stop with arrow keys moving between them (roving tabindex, as the WAI-ARIA Authoring Practices describe for composite widgets).

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `ChartCard`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ChartSeries = {
  name: string
  /** One number per category. */
  data: number[]
}

export type ChartPeriod = {
  id: string
  /** The text on the period switch: "This week". */
  label: string
  /** Labels along the bottom: "Mon", "Tue". */
  categories: string[]
  series: ChartSeries[]
  /** A headline figure for the period, shown above the chart. */
  summary?: { value: string; label: string }
}

export type ChartCardProps = Omit<React.ComponentProps<"section">, "title"> & {
  title: string
  description?: string
  type?: "bar" | "line" | "area"
  /** One entry per period. With a single period the switch is left out. */
  periods: ChartPeriod[]
  defaultPeriod?: string
  /** Added after each value: "%", " visits". */
  unit?: string
  /** A category whose readout shows until another is pointed at: today, say. */
  highlightIndex?: number
  /** Gridlines above the baseline. */
  ticks?: number
  heading?: "h2" | "h3" | "h4"
}
```

Defaults, when a prop is left out:

- `ChartCard`: `type = "bar"`, `unit = ""`, `ticks = 4`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ChartCard title="Bookings by day" description="Northgate Dental, all clinicians" type="bar" periods={bookings} highlightIndex={3} />
<ChartCard title="No-shows by week" description="Since text reminders were switched on" type="line" periods={noShows} />
```

## Keyboard and screen readers

The chart is one tab stop: Left and Right move between the points, Home and End jump to the ends, and each point is a button that reads out its label and every series' value. The period switch is a group of toggle buttons with aria-pressed. The same numbers are also in a visually hidden table with a caption, and series differ by fill and line pattern as well as colour.

## Done when

- The file exports `ChartCard` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
