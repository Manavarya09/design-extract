Build a React interface motion called `ScaleIn`: "Scale in".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-scale-in.json
```

It writes `components/motion/scale-in.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A small card grows in from 95% of its size while it fades, from the corner nearest its button, and leaves the same way in less time. Never from nothing.

## How it works

It never grows from nothing: 0.95 is enough to read as arriving. It grows from the corner nearest whatever called it (the origin prop). The entrance is CSS (@starting-style); the kit's usePresence keeps the element in the page until the exit has played, and reversing mid-flight turns round from where it is. Shown from the first render, it is simply there. With reduced motion it fades and does not change size.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ScaleIn`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ScaleInProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The size it grows from, where 1 is full size. 0.9 or more; never 0. */
  scale?: number
  /** The point it grows from, as CSS transform-origin: the side its trigger is on. */
  origin?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `ScaleIn`: `duration = 150`, `exitDuration = 100`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `scale = 0.95`, `origin = "center"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 50 to 800 in steps of 10. Default 150.
- `exitDuration` (Exit, ms): a number from 50 to 800 in steps of 10. Default 100.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `scale` (Grows from): a number from 0.5 to 1 in steps of 0.01. Default 0.95.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 150ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, scale $scale. Why: From 95% in 150ms is the shadcn/ui popover (zoom-in-95); the curve is Material 3 standard decelerate.
- **Exit**: 100ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 1, scale 1. Why: Exit in about two thirds of the entrance, as Material's paired transitions do.

The same timing, written as CSS, for reference:

```css
/* Show and hide it with the hidden attribute. */
.card {
  transform-origin: top left; /* the side its trigger is on */
  transition:
    opacity 150ms cubic-bezier(0, 0, 0, 1),
    scale 150ms cubic-bezier(0, 0, 0, 1),
    display 150ms allow-discrete;
}
.card[hidden] {
  display: none;
  opacity: 0;
  scale: 0.95;
  transition-duration: 100ms;
}
@starting-style {
  .card { opacity: 0; scale: 0.95; }
}
@media (prefers-reduced-motion: reduce) {
  .card, .card[hidden] { scale: 1; transition-duration: 150ms; }
  @starting-style {
    .card { scale: 1; }
  }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It fades in and out, in 150ms at most, and does not change size.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ScaleIn {...feel} show={found} origin="top left" className="w-64 max-w-full">
```

## Keyboard and screen readers

It wraps whatever you give it and adds no role. In the demo the card sits in a status region that is always in the page, so a screen reader says it when it arrives. While it leaves it is hidden from screen readers. Focus stays on the button.

## Done when

- The file exports `ScaleIn` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
