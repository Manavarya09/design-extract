Build a React animated effect called `SidewaysGallery`: "Sideways gallery".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/sideways-gallery.json
```

It writes `components/effects/sideways-gallery.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A pinned section where scrolling down moves a row of large panels sideways, with a progress line, panel numbers and a drift between picture and caption.

## How it works

It follows whatever scrolls it, a box or the window. With reduced motion it is an ordinary row you scroll sideways.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `SidewaysGallery`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SidewaysPanel = {
  title: string
  /** A short line under the title. */
  caption?: string
  /** The picture. Left out, one is drawn in the theme's colours. */
  image?: React.ReactNode
}

export type SidewaysGalleryProps = {
  /** The panels, in order. */
  panels?: SidewaysPanel[]
  /** Width of a panel in pixels. Never wider than 84% of the gallery. */
  panelWidth?: number
  /** Space between panels, in pixels. */
  gap?: number
  /** Pixels a picture drifts against its caption while its panel crosses the view. */
  parallax?: number
  /** Seconds the row takes to catch up with the scrolling. 0 follows it exactly. */
  smoothing?: number
  /** "soft" eases the row away from the first panel and into the last. */
  ease?: "none" | "soft"
  /** Colour the progress line starts with; it ends in the second accent. */
  color?: string
  /** The name of the gallery for screen readers. */
  label?: string
  className?: string
  /** A heading shown above the row while it is pinned. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `SidewaysGallery`: `panels = DEFAULT_PANELS`, `panelWidth = 520`, `gap = 28`, `parallax = 40`, `smoothing = 0.12`, `ease = "none"`, `color = "var(--primary)"`, `label = "Selected work"`

## Settings

Each of these is a prop, with this range and default:

- `panelWidth` (Panel width, px): a number from 280 to 760 in steps of 20. Default 520.
- `gap` (Gap, px): a number from 0 to 96 in steps of 4. Default 28.
- `parallax` (Picture drift, px): a number from 0 to 120 in steps of 5. Default 40.
- `smoothing` (Catches up in, seconds): a number from 0 to 0.6 in steps of 0.02. Default 0.12.
- `ease` (Start and finish): one of "none", "soft". Default "none".
- `color` (Progress colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SidewaysGallery {...rest} panels={…} panelWidth={560} />
<SidewaysGallery {...rest} panels={…}>
```

## Keyboard and screen readers

The gallery is a named region and each panel is a focusable group announced as its place in the row and its title; Tab moves through them in order and scrolls each one into the middle. With reduced motion nothing is pinned: it is an ordinary row that scrolls sideways.

## Done when

- The file exports `SidewaysGallery` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
