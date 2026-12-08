Build a React animated effect called `HoverImageList`: "Hover image list".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/hover-image-list.json
```

It writes `components/effects/hover-image-list.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A list of project titles in very large type; pointing at a row brings in a picture that trails the pointer, leans with its speed and swaps between rows.

## How it works

Keyboard focus, and reduced motion, show the picture docked at the side instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `HoverImageList`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HoverImageItem = {
  title: string
  /** A short note at the end of the row: a discipline, a year. */
  meta?: string
  href?: string
  /** The picture for the row. Left out, one is drawn in the theme's colours. */
  image?: React.ReactNode
}

export type HoverImageListProps = {
  /** The rows, in order. */
  items?: HoverImageItem[]
  /** Width of the picture in pixels. It is a quarter taller than wide, and never wider than 46% of the list. */
  imageSize?: number
  /** Seconds the picture trails the pointer by. 0 sticks to it. */
  lag?: number
  /** Degrees the picture leans when the pointer moves fast. */
  tilt?: number
  /** How one picture gives way to the next. */
  swap?: "clip" | "fade" | "slide"
  /** First colour of the line that lights above the row pointed at. */
  color?: string
  /** Walk through the rows without a pointer, until one arrives. */
  autoplay?: boolean
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `HoverImageList`: `items = DEFAULT_ITEMS`, `imageSize = 320`, `lag = 0.14`, `tilt = 10`, `swap = "clip"`, `color = "var(--primary)"`, `autoplay = false`, `label = "Selected work"`

## Settings

Each of these is a prop, with this range and default:

- `swap` (Swap between pictures): one of "clip", "fade", "slide". Default "clip".
- `imageSize` (Picture width, px): a number from 160 to 480 in steps of 10. Default 320.
- `lag` (Trails the pointer by, seconds): a number from 0 to 0.5 in steps of 0.02. Default 0.14.
- `tilt` (Lean, degrees): a number from 0 to 24 in steps of 1. Default 10.
- `color` (Line colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HoverImageList {...rest} items={…} imageSize={300} autoplay className="w-full" />
<HoverImageList {...rest} items={…} autoplay />
```

## Keyboard and screen readers

The rows are ordinary links in a named list and the pictures are decoration, hidden from screen readers. Tab moves through the rows and shows each picture docked at the side. With reduced motion the picture appears beside its row and does not follow the pointer or lean.

## Done when

- The file exports `HoverImageList` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
