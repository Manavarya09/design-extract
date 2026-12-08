Build a React animated effect called `SpotlightBento`: "Spotlight bento".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/spotlight-bento.json
```

It writes `components/effects/spotlight-bento.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A six-cell feature grid where one soft spotlight follows the pointer and lights each cell's hairline border, over small live product pictures.

## How it works

A feature grid of six cells in mixed sizes. One soft spotlight follows the pointer across the whole grid: it lights the 1px border of every cell it passes and warms the surface just under it. Each cell holds a small live picture of the product that starts when the cell comes into view: a latency line drawing itself, a trace waterfall filling in, an alert moving from firing to resolved, a deploy log typing, regions pulsing on a map and an on-call shift running down. With reduced motion every picture shows its finished state and nothing moves on its own.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `SpotlightBento`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SpotlightBentoProps = {
  /** Diameter of the spotlight, in pixels. */
  size?: number
  /** How bright the spotlight is on the borders, 0 to 1. */
  strength?: number
  /** Colour of the spotlight and of the accents in the pictures. */
  color?: string
  /** Whether the cells hold their live pictures. Off leaves the words alone. */
  illustrations?: boolean
  /** Corner radius of the cells, in pixels. */
  radius?: number
  /** Small line above the heading. */
  eyebrow?: string
  heading?: string
  lede?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SpotlightBento`: `size = 420`, `strength = 0.6`, `color = "var(--primary)"`, `illustrations = true`, `radius = 16`, `eyebrow = "Platform"`, `heading = "One place to look when production breaks"`

## Settings

Each of these is a prop, with this range and default:

- `size` (Spotlight size, px): a number from 200 to 800 in steps of 20. Default 420.
- `strength` (Spotlight strength): a number from 0 to 1 in steps of 0.05. Default 0.6.
- `color` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".
- `illustrations` (Live pictures): true or false. Default true.
- `radius` (Corner radius, px): a number from 0 to 32 in steps of 2. Default 16.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SpotlightBento {...props} className={…} />
```

## Keyboard and screen readers

Each cell is an article with a real heading and text; the live pictures and the light are decoration and hidden from screen readers. Nothing in the grid takes focus. With reduced motion every picture shows its finished state and nothing moves on its own.

## Done when

- The file exports `SpotlightBento` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
