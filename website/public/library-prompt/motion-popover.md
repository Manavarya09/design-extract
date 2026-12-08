Build a React interface motion called `OriginPopover`: "Origin-aware popover".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-popover.json
```

It writes `components/motion/popover.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A popover that grows out of the button that opened it: from 95% of its size, anchored on the corner that touches the button, with a fade. It leaves the same way in less time.

## How it works

A popover that grows out of the button that opened it: it starts at 95% of its size with transform-origin on the corner nearest the button, and fades. The motion is two CSS transitions; @starting-style gives the entrance and the kit's usePresence keeps the panel in the page until the exit has played, so pressing the button again mid-flight turns it round from where it is. With reduced motion it fades and does not change size. It is placed with plain CSS beside its button (no collision handling): choose the side and the alignment yourself.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `OriginPopover`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type OriginPopoverProps = {
  /** The button's label. */
  label: React.ReactNode
  /** The panel's name, shown as its heading. */
  title: string
  children?: React.ReactNode
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Which side of the button the panel sits on. */
  side?: "bottom" | "top"
  /** Which edge of the button the panel lines up with. */
  align?: "start" | "end"
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The size it grows from, where 1 is full size. Never 0. */
  scale?: number
  /** Classes for the button. */
  buttonClassName?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `OriginPopover`: `side = "bottom"`, `align = "start"`, `duration = 150`, `exitDuration = 100`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `scale = 0.95`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 60 to 800 in steps of 10. Default 150.
- `exitDuration` (Exit, ms): a number from 40 to 800 in steps of 10. Default 100.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `scale` (Grows from): a number from 0.5 to 1 in steps of 0.01. Default 0.95.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 150ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, scale $scale at the trigger corner. Why: 150ms from 95%, with the origin at the trigger, is how the shadcn/ui popover is set on Radix's transform-origin variable; the curve is Material 3 standard decelerate.
- **Exit**: 100ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 1, scale 1. Why: Exit in about two thirds of the entrance, as Material's menus and dialogs do.

The same timing, written as CSS, for reference:

```css
/* The panel sits under the right edge of its button, so it grows
   from its top right corner. Change the origin with the placement. */
.popover {
  transform-origin: top right;
  opacity: 1;
  scale: 1;
  transition: opacity 150ms cubic-bezier(0, 0, 0, 1), scale 150ms cubic-bezier(0, 0, 0, 1);
}
@starting-style {
  .popover { opacity: 0; scale: 0.95; }
}
.popover[data-state="closed"] {
  opacity: 0;
  scale: 0.95;
  transition-duration: 100ms;
}
@media (prefers-reduced-motion: reduce) {
  .popover, .popover[data-state="closed"] { scale: 1; }
  @starting-style { .popover { scale: 1; } }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It fades in and out and does not change size.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<OriginPopover {...feel} open={open} onOpenChange={setOpen} align="end" title="Show visits in" label={…} >
```

## Keyboard and screen readers

The button says it opens a dialog and whether it is open. Opening it from the button moves focus to the first control in the panel; Escape, or the button again, closes it and focus returns to the button. Tabbing out or pressing the page behind closes it. The panel is named by its heading.

## Done when

- The file exports `OriginPopover` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
