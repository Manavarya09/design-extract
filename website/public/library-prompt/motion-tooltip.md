Build a React interface motion called `Tooltip`: "Tooltip".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-tooltip.json
```

It writes `components/motion/tooltip.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A button's name fades in above it after the pointer has rested there. Slide to a neighbouring button and its name is there at once, with no wait and no animation.

## How it works

The motion is CSS: the wait is the transition's delay, the arrival a short fade from just under full size, growing from the edge nearest the button, and the exit a quicker fade with no wait. Tooltips hand off: while one is showing, or just after (a timer on the kit's clock), the next button's tooltip is there at once, with no wait and no animation, and the old one is gone in the same frame. Keyboard focus shows it without the wait. With reduced motion it fades and does not grow.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Tooltip`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TooltipProps = {
  /** The tooltip's words. They are also the button's name for screen readers. */
  label: string
  /** What the button shows: an icon. */
  children: React.ReactNode
  onClick?: () => void
  /** Shows it whatever the pointer is doing, when you hold the state yourself. */
  open?: boolean
  /** Which side of the button it sits on. */
  side?: "top" | "bottom"
  /** Milliseconds the pointer rests before it shows. */
  delay?: number
  /** Milliseconds to fade in. */
  duration?: number
  /** Milliseconds to fade out. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** The size it grows from, where 1 is full size. */
  scale?: number
  /** Milliseconds after one tooltip closes during which the next opens at once. */
  handoff?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `Tooltip`: `side = "top"`, `delay = 400`, `duration = 125`, `exitDuration = 80`, `easing = "ease-out"`, `scale = 0.97`, `handoff = 300`

## Settings

Each of these is a prop, with this range and default:

- `delay` (Wait, ms): a number from 0 to 600 in steps of 20. Default 400.
- `duration` (Enter, ms): a number from 40 to 500 in steps of 5. Default 125.
- `exitDuration` (Exit, ms): a number from 20 to 500 in steps of 5. Default 80.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".
- `scale` (Grows from): a number from 0.5 to 1 in steps of 0.01. Default 0.97.

## The feel, in numbers

It is set off by pointing at it, and equally by keyboard focus. Hold to these values; they are the point of the piece.

- **Enter**: 125ms with `ease-out`. Starts from: opacity 0, scale $scale. Why: 125ms ease-out from 97% is common practice for tooltips (Base UI's examples are close); the wait is inside the 300 to 700ms that Radix and Base UI default to.
- **Exit**: 80ms with `ease-out`. Starts from: opacity 1. Why: Common practice: a tooltip leaves in about two thirds of its entrance and does not shrink, so it is gone before the pointer reaches anything else.
- **Handoff**: 1ms with `linear`. Why: No wait and no animation for the next tooltip within 300ms of the last, as Radix's skip delay and Base UI's instant state do.

The same timing, written as CSS, for reference:

```css
/* Add the element on hover: the wait is the transition's delay. Set
   --wait to 0 on keyboard focus. Set data-instant when another tooltip
   was open in the last 300ms: no wait and no animation. */
.tooltip {
  --wait: 400ms;
  transform-origin: bottom center;
  opacity: 1;
  scale: 1;
  transition: opacity 125ms ease-out var(--wait), scale 125ms ease-out var(--wait);
}
@starting-style {
  .tooltip { opacity: 0; scale: 0.97; }
}
.tooltip[data-state="closed"] {
  opacity: 0;
  transition: opacity 80ms ease-out;
}
.tooltip[data-instant] { transition: none; }
@media (prefers-reduced-motion: reduce) {
  @starting-style { .tooltip { scale: 1; } }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It fades in and out and does not grow. The wait and the handoff are unchanged.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Tooltip {...feel} label={tool.label} open={…}>
```

## Keyboard and screen readers

The words are the button's accessible name, so a screen reader has them without the tooltip; the bubble itself is hidden from it. Keyboard focus shows the tooltip with no wait, Escape hides it, and focus never moves. Touch does not open it.

## Done when

- The file exports `Tooltip` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
