Build a React website section called `StatsRow`: "Stats row".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/stats-row.json
```

It writes `components/website-pack/stats-row.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Three large figures, each with a chart drawn from the numbers you pass: a trend line, bars, and a ratio.

## How it works

Written for the pack; no third-party code. Each figure has a small chart drawn in SVG from the numbers you pass, so the picture and the claim agree.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `StatsRow`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StatsRowItem = {
  value: string
  label: string
  /** line: a trend from `series`. bars: one bar per value in `series`. ratio: `series[0]` out of `series[1]` dots. */
  chart?: "line" | "bars" | "ratio"
  series?: number[]
}

export type StatsRowProps = {
  title?: string
  source?: string
  stats?: StatsRowItem[]
  className?: string
}
```

Defaults, when a prop is left out:

- `StatsRow`: `title = "What changes after a clinic switches"`, `stats = defaultStats`

## Keyboard and screen readers

A description list: each figure is read with its label. The charts repeat the figures and are hidden from screen readers.

## Done when

- The file exports `StatsRow` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
