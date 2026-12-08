Build a React interface motion called `SlowSettle`: "Slow settle".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-slow-settle.json
```

It writes `components/motion/slow-settle.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A large picture appears from under a veil of the page's colour, a little enlarged, and goes on easing back to its own size for two seconds after it can be seen.

## How it works

The long tail is the point: the page feels as if it is still coming to rest. Leaving, the veil comes back quickly and the picture resets behind it, unseen. Only scale and opacity are animated, in CSS transitions. With reduced motion the veil fades and the picture does not change size.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SlowSettle`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SlowSettleProps = {
  /** Whether it is shown. */
  show: boolean
  /** The picture. It should fill the frame. */
  children: React.ReactNode
  /** Milliseconds the picture takes to come to rest. */
  duration?: number
  /** Milliseconds the veil takes to lift. */
  veil?: number
  /** Milliseconds to cover it again. */
  exitDuration?: number
  /** The size the picture starts at, where 1 is its own size. */
  zoom?: number
  /** The curve of the settling, as CSS. A long, soft ease-out. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}
```

Defaults, when a prop is left out:

- `SlowSettle`: `duration = 2400`, `veil = 900`, `exitDuration = 400`, `zoom = 1.16`, `easing = "cubic-bezier(0.22, 1, 0.36, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Settles, ms): a number from 600 to 5000 in steps of 100. Default 2400.
- `veil` (Veil lifts, ms): a number from 150 to 2400 in steps of 50. Default 900.
- `exitDuration` (Covered, ms): a number from 100 to 1200 in steps of 50. Default 400.
- `zoom` (Starts at, times): a number from 1 to 1.5 in steps of 0.01. Default 1.16.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.22, 1, 0.36, 1)".

## The feel, in numbers

It is set off by arriving on the page. Hold to these values; they are the point of the piece.

- **The picture settles**: 2400ms with `cubic-bezier(0.22, 1, 0.36, 1)`. Starts from: a little larger than its own size. Why: Common practice for the opening picture of a journal or campaign page: two seconds or more on a soft quintic ease-out, so the last second is barely moving.
- **The veil lifts**: 900ms with `cubic-bezier(0.33, 0, 0.67, 1)`. Starts from: the page's colour, opaque. Why: Well under half the settling, so the picture is seen while it still has most of its way to go.
- **Covered again**: 400ms with `linear`. Starts from: clear. Why: A short fade; the picture resets behind it, unseen.

The same timing, written as CSS, for reference:

```css
.frame { position: relative; overflow: hidden; }
.frame img {
  scale: 1.16;
  transition: scale 0s 400ms; /* resets once the veil is back */
}
.frame::after {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--background);
  transition: opacity 400ms linear;
}
.frame.shown img {
  scale: 1;
  transition: scale 2400ms cubic-bezier(0.22, 1, 0.36, 1);
}
.frame.shown::after {
  opacity: 0;
  transition: opacity 900ms cubic-bezier(0.33, 0, 0.67, 1);
}
@media (prefers-reduced-motion: reduce) {
  .frame img { scale: 1; transition: none; }
  .frame::after, .frame.shown::after { transition-duration: 150ms; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It plays when it arrives; nothing else on the page moves by itself.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The veil fades in 150ms and the picture stays at its own size.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SlowSettle {...feel} show={show} className="aspect-[16/9] rounded-card bg-muted">
```

## Keyboard and screen readers

It wraps whatever you give it and adds no role; the veil is decoration and hidden from screen readers. Give the picture its own alternative text if it needs one. Nothing takes focus.

## Done when

- The file exports `SlowSettle` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
