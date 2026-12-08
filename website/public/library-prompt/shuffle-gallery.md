Build a React animated effect called `ShuffleGallery`: "Shuffle gallery".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/shuffle-gallery.json
```

It writes `components/effects/shuffle-gallery.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A packed grid of tiles of different heights that glide to their new places when you filter, shuffle or resize; leaving tiles shrink away and new ones grow in.

## How it works

When the filter changes, the order is shuffled or the container is resized, every tile glides from where it was to where it belongs; tiles that leave shrink and fade, and tiles that arrive grow in.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ShuffleGallery`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ShuffleGalleryItem = {
  id: string
  /** Height divided by width. 1 is a square, 1.4 is a tall tile. */
  ratio?: number
  /** The filter this tile belongs to. */
  category?: string
  content: React.ReactNode
}

export type ShuffleGalleryProps = {
  items?: ShuffleGalleryItem[]
  /** A fixed number of columns. 0 works it out from the width. */
  columns?: number
  /** The narrowest a column may be, in pixels, when the number is worked out. */
  minColumnWidth?: number
  /** Space between tiles, in pixels. */
  gap?: number
  /** Seconds a tile takes to reach its new place. */
  duration?: number
  /** Seconds between one tile setting off and the next. */
  stagger?: number
  /** How the tiles move. */
  easing?: "smooth" | "spring" | "snappy"
  /** Show the filter and Shuffle buttons. */
  controls?: boolean
  /** Shuffle by itself every couple of seconds, while nobody is using it. */
  autoplay?: boolean
  /** Label of the filter that shows everything. */
  allLabel?: string
  /** Accessible name of the group of filter buttons. */
  filterLabel?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `ShuffleGallery`: `items = NO_ITEMS`, `columns = 0`, `minColumnWidth = 140`, `gap = 12`, `duration = 0.6`, `stagger = 0.025`, `easing = "smooth"`, `controls = true`, `autoplay = false`, `allLabel = "All"`, `filterLabel = "Show"`

## Settings

Each of these is a prop, with this range and default:

- `minColumnWidth` (Narrowest column, px): a number from 100 to 320 in steps of 10. Default 140.
- `gap` (Gap, px): a number from 0 to 32 in steps of 2. Default 12.
- `duration` (Duration, seconds): a number from 0.2 to 1.6 in steps of 0.05. Default 0.6.
- `stagger` (Delay between tiles, seconds): a number from 0 to 0.1 in steps of 0.005. Default 0.025.
- `easing` (Movement): one of "smooth", "spring", "snappy". Default "smooth".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ShuffleGallery {...props} items={…} autoplay controls={false} columns={4} gap={14} />
<ShuffleGallery filterLabel="Show clinics" {...props} items={items} className="mt-8" />
```

## Keyboard and screen readers

The filters are a labelled group of toggle buttons with aria-pressed, Shuffle is a button, and the number of tiles showing is announced politely. Tiles are a list in the same order they are placed, so reading and Tab order run top to bottom, left to right; tiles on their way out are inert. With reduced motion the layout changes at once.

## Done when

- The file exports `ShuffleGallery` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
