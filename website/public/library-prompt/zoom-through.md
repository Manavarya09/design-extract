Build a React animated effect called `ZoomThrough`: "Zoom through".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/zoom-through.json
```

It writes `components/effects/zoom-through.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A pinned section where scrolling pushes the camera through a cluster of framed pictures until the middle one fills the view and becomes the next section.

## How it works

Scrolling pushes the camera in through the middle one: every frame grows at its own rate and leaves past the edges, the headline tracks out and fades, and the middle picture grows until it fills the view and carries the next section. Follows whatever scrolls it, a box or the window.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ZoomThrough`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ZoomThroughProps = {
  /** How many pictures, the middle one included. From 3 to 9. */
  frames?: number
  /** How large the nearest frame grows; the others grow less, by depth. */
  maxScale?: number
  /** How long the push lasts, in heights of the scrolling area. */
  distance?: number
  /** Corner radius of the frames, in pixels. */
  radius?: number
  /** A short headline over the cluster. It tracks out and fades as the camera moves. */
  headline?: string
  /** Draws picture number `index` (0 is the middle one). Without it the pictures are drawn in theme colours. */
  renderFrame?: (index: number) => React.ReactNode
  className?: string
  /** The next section: it appears over the middle picture once that fills the view. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `ZoomThrough`: `frames = 7`, `maxScale = 8`, `distance = 1.6`, `radius = 14`, `headline = "Selected work"`

## Settings

Each of these is a prop, with this range and default:

- `frames` (Pictures): a number from 3 to 9 in steps of 1. Default 7.
- `maxScale` (Largest scale): a number from 2 to 16 in steps of 0.5. Default 8.
- `distance` (Scroll length, heights of the view): a number from 0.6 to 3 in steps of 0.1. Default 1.6.
- `radius` (Picture corners, px): a number from 0 to 40 in steps of 2. Default 14.
- `headline` (Headline): text. Default "Selected work".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ZoomThrough {...props} renderFrame={frame} distance={…}>
<ZoomThrough {...props} renderFrame={frame}>
```

## Keyboard and screen readers

The pictures are decoration and hidden from screen readers; the headline and the next section are ordinary content, and focusing a link in the next section scrolls it into view. Nothing needs a pointer: it follows the scroll position of the page or box it is in. With reduced motion nothing pins: it is the headline, a plain grid of the pictures, then the next section.

## Done when

- The file exports `ZoomThrough` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
