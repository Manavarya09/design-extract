Build a React animated effect called `LogoSwap`: "Logo swap".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/logo-swap.json
```

It writes `components/effects/logo-swap.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A grid of customer logos whose cells take turns changing to a logo that is not showing, by turning over, sliding through or blurring across.

## How it works

A grid of customer logos with more logos than cells. Every so often one cell changes to a logo that is not showing: the tile turns over, the logo slides through, or it blurs across. The cells keep their size, so nothing around them shifts, and in time every logo has its turn.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `LogoSwap`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `card`, `card-foreground`, `primary`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LogoSwapItem = {
  /** The company's name, read out once in a plain list. */
  name: string
  /** The logo itself: any element, usually an SVG and a word. */
  mark: React.ReactNode
}

export type LogoSwapProps = {
  /** Every logo. Give more than there are cells, so there is something to change to. */
  logos?: LogoSwapItem[]
  /** Columns on a wide container; fewer are used when it is narrow. */
  columns?: number
  /** Rows on a wide container. Columns times rows is the number of cells. */
  rows?: number
  /** Seconds between one change and the next. */
  interval?: number
  /** Seconds one change takes. */
  duration?: number
  /** How a cell changes: the tile turns over, the logo slides through, or it blurs across. */
  style?: "flip" | "slide" | "blur"
  /** Hold still while the pointer is over the grid. */
  pauseOnHover?: boolean
  /** Colour of the outline on a cell that has just changed. Any CSS colour. */
  glow?: string
  /** A number that fixes the order of changes. */
  seed?: number
  /** A heading for the list screen readers get. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `LogoSwap`: `logos = DEFAULT_LOGOS`, `columns = 4`, `rows = 2`, `interval = 1.6`, `duration = 0.7`, `style = "flip"`, `pauseOnHover = true`, `glow = "var(--ring)"`, `seed = 7`, `label = "Customers"`

## Settings

Each of these is a prop, with this range and default:

- `style` (Change): one of "flip", "slide", "blur". Default "flip".
- `interval` (Time between changes, seconds): a number from 0.6 to 5 in steps of 0.1. Default 1.6.
- `duration` (Duration, seconds): a number from 0.3 to 1.6 in steps of 0.05. Default 0.7.
- `columns` (Columns): a number from 2 to 5 in steps of 1. Default 4.
- `rows` (Rows): a number from 1 to 3 in steps of 1. Default 2.
- `pauseOnHover` (Hold while pointed at): true or false. Default true.
- `glow` (Light on a new logo): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LogoSwap {...rest} logos={LOGOS} columns={3} rows={3} interval={…} pauseOnHover={false} />
<LogoSwap {...rest} logos={LOGOS} label="Clinics that use Harbor" />
```

## Keyboard and screen readers

Screen readers get every company name once, as a plain list; the changing grid is hidden from them. Nothing in it needs the keyboard. With reduced motion the first set of logos is shown and nothing changes.

## Done when

- The file exports `LogoSwap` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
