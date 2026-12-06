Build a React animated effect called `HoverImageList`: "Hover image list".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A list of project titles in very large type; pointing at a row brings in a picture that trails the pointer, leans with its speed and swaps between rows.

## How it works

A list of titles in very large type, each one a link. Pointing at a row brings in a picture that trails the pointer, leans with its speed and swaps as you move between rows, while the other rows dim. Keyboard focus, and reduced motion, show the picture docked at the side instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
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

## Settings

Each of these is a prop, with this range and default:

- `swap` (Swap between pictures): one of "clip", "fade", "slide". Default "clip".
- `imageSize` (Picture width, px): a number from 160 to 480 in steps of 10. Default 320.
- `lag` (Trails the pointer by, seconds): a number from 0 to 0.5 in steps of 0.02. Default 0.14.
- `tilt` (Lean, degrees): a number from 0 to 24 in steps of 1. Default 10.
- `color` (Glow and line colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The rows are ordinary links in a named list and the pictures are decoration, hidden from screen readers. Tab moves through the rows and shows each picture docked at the side. With reduced motion the picture appears beside its row and does not follow the pointer or lean.

## Done when

- The file exports `HoverImageList` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
