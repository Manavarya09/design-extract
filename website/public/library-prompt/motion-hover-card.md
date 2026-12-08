Build a React interface motion called `HoverCard`: "Hover card".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-hover-card.json
```

It writes `components/motion/hover-card.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A preview card that appears beside a name after the pointer has paused on it for 600ms, and stays 300ms after the pointer leaves, long enough to move into it.

## How it works

It is patient on purpose: a long wait before it opens, so passing over the name shows nothing, and a shorter wait before it closes. Both waits are the delays of two CSS transitions, so they slow down with everything else; the arrival is a fade from 96% growing out of the name's corner, the exit a quicker fade. Coming back before it has gone cancels the exit where it is. Keyboard focus opens it without the wait. With reduced motion it fades and does not grow; the waits are unchanged.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `HoverCard`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `popover`, `popover-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HoverCardProps = {
  /** What is hovered: a name, as a rule. */
  label: React.ReactNode
  /** What the card shows. */
  children: React.ReactNode
  /** The card's name for screen readers. */
  cardLabel?: string
  onClick?: () => void
  /** Shows it whatever the pointer is doing, when you hold the state yourself. */
  open?: boolean
  /** Which side of the name the card sits on. */
  side?: "bottom" | "top"
  /** Milliseconds the pointer rests on the name before the card opens. */
  delay?: number
  /** Milliseconds the card stays after the pointer has left. */
  closeDelay?: number
  /** Milliseconds to fade in. */
  duration?: number
  /** Milliseconds to fade out. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** The size it grows from, where 1 is full size. */
  scale?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `HoverCard`: `side = "bottom"`, `delay = 600`, `closeDelay = 300`, `duration = 150`, `exitDuration = 100`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `scale = 0.96`

## Settings

Each of these is a prop, with this range and default:

- `delay` (Wait to open, ms): a number from 0 to 1000 in steps of 50. Default 600.
- `closeDelay` (Wait to close, ms): a number from 0 to 600 in steps of 50. Default 300.
- `duration` (Enter, ms): a number from 100 to 600 in steps of 10. Default 150.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `scale` (Grows from): a number from 0.5 to 1 in steps of 0.01. Default 0.96.

## The feel, in numbers

It is set off by pointing at it, and equally by keyboard focus. Hold to these values; they are the point of the piece.

- **Enter**: 150ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, scale $scale at the name's corner. Why: Radix's hover card waits 700ms and Base UI's preview card 600ms before opening; 150ms from 96% is the shadcn/ui hover card, on Material 3 standard decelerate.
- **Exit**: 100ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 1. Why: Radix and Base UI both keep the card 300ms after the pointer leaves, so it can be reached; then it fades in two thirds of its entrance.

The same timing, written as CSS, for reference:

```css
/* Add the card when the pointer enters the name; set data-state to
   closed when it leaves both, and remove it when the fade has ended.
   The two waits are the transitions' delays. */
.hover-card {
  transform-origin: top left;
  opacity: 1;
  scale: 1;
  transition: opacity 150ms cubic-bezier(0, 0, 0, 1) 600ms, scale 150ms cubic-bezier(0, 0, 0, 1) 600ms;
}
@starting-style {
  .hover-card { opacity: 0; scale: 0.96; }
}
.hover-card[data-state="closed"] {
  opacity: 0;
  transition: opacity 100ms cubic-bezier(0, 0, 0, 1) 300ms;
}
@media (prefers-reduced-motion: reduce) {
  @starting-style { .hover-card { scale: 1; } }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It fades in and out and does not grow. Both waits are unchanged.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HoverCard {...feel} label={v.name} cardLabel={…} open={…}>
```

## Keyboard and screen readers

The name is a button and the card is its description. Keyboard focus opens the card with no wait, Tab goes on into the card's own controls, Escape or moving on closes it, and focus is never moved for you. Touch does not open it.

## Done when

- The file exports `HoverCard` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
