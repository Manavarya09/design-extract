Build a React interface motion called `MotionDialog`: "Dialog in and out".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-dialog.json
```

It writes `components/motion/dialog.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A modal that fades in and grows from 95% of its size, and leaves the same way in less time. CSS only, on the browser's own dialog element.

## How it works

It fades in and grows from just under full size, and leaves the same way, faster. The motion is CSS only: @starting-style gives the entrance, and "allow-discrete" on display and overlay keeps the dialog in the top layer until the exit has played. The scrim behind it fades on the same clock. Closing mid-entrance (or opening again mid-exit) turns the transition round from where it is.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `MotionDialog`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `popover`, `popover-foreground`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MotionDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The dialog's name, shown as its heading. */
  title: string
  children?: React.ReactNode
  /** Buttons, shown at the foot. */
  footer?: React.ReactNode
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The size it grows from, where 1 is full size. Never 0. */
  scale?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `MotionDialog`: `duration = 200`, `exitDuration = 150`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `scale = 0.95`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 80 to 800 in steps of 10. Default 200.
- `exitDuration` (Exit, ms): a number from 50 to 800 in steps of 10. Default 150.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `scale` (Grows from): a number from 0.5 to 1 in steps of 0.01. Default 0.95.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 200ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, scale $scale. Why: 200ms from 95% is the shadcn/ui dialog; the curve is Material 3 standard decelerate.
- **Exit**: 150ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 1, scale 1. Why: Exit in about three quarters of the entrance, as Material's dialogs do.

The same timing, written as CSS, for reference:

```css
dialog {
  opacity: 0;
  scale: 0.95;
  transition:
    opacity 150ms cubic-bezier(0, 0, 0, 1),
    scale 150ms cubic-bezier(0, 0, 0, 1),
    overlay 150ms allow-discrete,
    display 150ms allow-discrete;
}
dialog[open] {
  opacity: 1;
  scale: 1;
  transition-duration: 200ms;
}
@starting-style {
  dialog[open] { opacity: 0; scale: 0.95; }
}
dialog::backdrop {
  opacity: 0;
  transition: opacity 150ms linear, overlay 150ms allow-discrete, display 150ms allow-discrete;
}
dialog[open]::backdrop { opacity: 1; transition-duration: 200ms; }
@starting-style {
  dialog[open]::backdrop { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  dialog, dialog[open] { scale: 1; }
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
<MotionDialog {...feel} open={open} onOpenChange={setOpen} title={…} footer={ <> <button type="button" className={BTN_QUIET} onClick={…}> Keep it </button> <button type="button" className={BTN} onClick={…}> Cancel the…>
```

## Keyboard and screen readers

A native modal dialog: focus moves into it when a person opens it, Tab stays inside, Escape closes it and focus returns to the button that opened it. It is named by its heading. Pressing the page behind closes it too.

## Done when

- The file exports `MotionDialog` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
