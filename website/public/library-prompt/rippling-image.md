Build a React animated effect called `RipplingImage`: "Rippling image".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/rippling-image.json
```

It writes `components/effects/rippling-image.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A picture drawn through WebGL that ripples like water where the pointer moves, splits its colours slightly at the crests and settles back.

## How it works

A picture drawn through WebGL that behaves like the surface of water: the pointer leaves a wake of ripples that bend the picture, split its colours slightly at the crests and settle back, and a single wave crosses the whole picture when the pointer arrives. The picture is anything a canvas can draw; without one it paints its own dusk scene in the theme's colours.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `RipplingImage`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `card`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RipplingImageDraw = (ctx: CanvasRenderingContext2D, width: number, height: number, color: (css: string) => Rgb) => void

export type RipplingImageProps = {
  /** How far the ripples bend the picture. 0 leaves it still. */
  strength?: number
  /** Width of a ripple, as a share of the picture's height. */
  rippleSize?: number
  /** Seconds a ripple takes to settle. */
  decay?: number
  /** How far red and blue part at the crests. 0 keeps the colours together. */
  chromatic?: number
  /** The picture: a function that paints it, or an image, video or canvas element. */
  src?: RipplingImageDraw | CanvasImageSource
  /** What the picture shows, for screen readers. */
  alt?: string
  /** While no pointer is over it, a ghost pointer draws slow loops across the picture. */
  ghost?: boolean
  className?: string
}
```

Defaults, when a prop is left out:

- `RipplingImage`: `strength = 1`, `rippleSize = 0.14`, `decay = 1.8`, `chromatic = 0.4`, `alt = "A low sun over still water at dusk"`, `ghost = false`

## Settings

Each of these is a prop, with this range and default:

- `strength` (Strength): a number from 0 to 3 in steps of 0.1. Default 1.
- `rippleSize` (Ripple size, share of height): a number from 0.05 to 0.4 in steps of 0.01. Default 0.14.
- `decay` (Settles in, seconds): a number from 0.4 to 5 in steps of 0.1. Default 1.8.
- `chromatic` (Colour separation): a number from 0 to 1.5 in steps of 0.05. Default 0.4.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<RipplingImage {...props} ghost className="h-screen w-full" />
<RipplingImage {...props} ghost className="mt-8 aspect-[4/3] w-full rounded-card border border-border sm:aspect-[16/8]" />
```

## Keyboard and screen readers

The wrapper is an image with a text description; the canvas itself is hidden from screen readers. There is nothing to operate, so the keyboard is not involved. With reduced motion, or without WebGL, it is the still picture on a plain canvas.

## Done when

- The file exports `RipplingImage` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
