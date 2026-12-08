Build a React UI component called `StatCards`: "Stat cards".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/stat-cards.json
```

It writes `components/designlang/stat-cards.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Tiles for headline numbers: a label, a value in tabular figures, the change against the last period, and a sparkline drawn in SVG from a series. One tile can be picked out in inverted colours; comfortable and compact densities, as separate tiles or joined into one strip.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a server component: it sends no script. Do not add state or effects.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- The file exports `StatCard`, `Sparkline`, `StatCards`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StatChange = {
  direction: "up" | "down" | "flat"
  /** How much, without the direction: "12%", "3". Leave out when flat. */
  value?: string
  /** What it is compared with: "on last week". */
  label?: string
}

export type StatCardProps = Omit<React.ComponentProps<"div">, "children"> & {
  label: string
  value: string
  /** A small unit after the value: "days", "%". */
  unit?: string
  change?: StatChange
  /** Numbers for the sparkline, oldest first. */
  series?: number[]
  /** What the sparkline shows, for screen readers. A plain summary is written if left out. */
  seriesLabel?: string
  /** Inverted colours, for the one tile that matters most. */
  emphasis?: boolean
  density?: "comfortable" | "compact"
}

export type SparklineProps = Omit<React.ComponentProps<"div">, "children"> & {
  series: number[]
  /** What the line shows, for screen readers. */
  label?: string
  /** Set when it sits on the inverted fill. */
  emphasis?: boolean
}

export type StatCardsProps = Omit<React.ComponentProps<"div">, "children"> & {
  items?: StatCardProps[]
  density?: "comfortable" | "compact"
  /** One panel with hairlines between the tiles, instead of separate tiles. */
  joined?: boolean
  /** Tiles in a row on a wide screen. */
  columns?: 2 | 3 | 4
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `StatCard`: `emphasis = false`, `density = "comfortable"`
- `Sparkline`: `emphasis = false`
- `StatCards`: `density = "comfortable"`, `joined = false`, `columns = 4`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<StatCards items={week} />
<StatCards items={today} density="compact" joined />
```

## Keyboard and screen readers

Each tile is a group named by its label. The change is said in words ("Up 12% on last week") with an arrow beside it, so it never depends on colour. The sparkline is decorative to the eye and comes with a visually hidden sentence describing the trend.

## Done when

- The file exports `StatCard`, `Sparkline`, `StatCards` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
