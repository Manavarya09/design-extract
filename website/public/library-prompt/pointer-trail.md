Build a React animated effect called `PointerTrail`: "Pointer trail".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/pointer-trail.json
```

It writes `components/effects/pointer-trail.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Inside its area the pointer leaves a trail: dots that shrink and fade, a ribbon that tapers away, or grid squares that light up and go out.

## How it works

One canvas lies over the content and never takes a click; its loop sleeps whenever the trail is empty.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `PointerTrail`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PointerTrailProps = {
  /** What the pointer leaves behind. */
  shape?: "dots" | "ribbon" | "squares"
  /** Colour of the trail at the pointer. Any CSS colour. */
  color?: string
  /** Colour the trail turns as it ages; the same as `color` keeps it one colour. */
  colorTo?: string
  /** Dot size, or the ribbon's width at the pointer, in pixels. */
  size?: number
  /** How long a mark lasts, in seconds; a longer life is a longer trail. */
  length?: number
  /** Size of a square, in pixels. Only for "squares". */
  grid?: number
  /** Trace a slow figure of eight until the pointer first moves, so there is something to see. */
  idle?: boolean
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `PointerTrail`: `shape = "ribbon"`, `color = "var(--primary)"`, `colorTo = "var(--ring)"`, `size = 14`, `length = 0.8`, `grid = 28`, `idle = false`

## Settings

Each of these is a prop, with this range and default:

- `shape` (Shape): one of "ribbon", "dots", "squares". Default "ribbon".
- `color` (Colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `colorTo` (Colour as it ages): a CSS colour, by default a theme variable. Default "var(--ring)".
- `size` (Size, px): a number from 3 to 40 in steps of 1. Default 14.
- `length` (Life of a mark, seconds): a number from 0.2 to 2.5 in steps of 0.1. Default 0.8.
- `grid` (Square size, px (grid squares)): a number from 12 to 64 in steps of 2. Default 28.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PointerTrail {...rest} idle size={…} length={…} grid={…} className="h-[630px] w-full" >
<PointerTrail {...rest} idle className="grid min-h-[24rem] w-full max-w-4xl place-items-center rounded-card border border-border bg-card px-6 py-14 text-center">
```

## Keyboard and screen readers

The trail is drawn on one canvas that is hidden from screen readers and never takes a click, so the content under it reads and works as usual by keyboard. With reduced motion no trail is drawn at all.

## Done when

- The file exports `PointerTrail` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
