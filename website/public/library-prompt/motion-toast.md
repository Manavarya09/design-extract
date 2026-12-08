Build a React interface motion called `Toast`: "Toast in".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-toast.json
```

It writes `components/motion/toast.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A toast slides in from its edge, from its own height away, with a fade, and leaves the same way in half the time. CSS only.

## How it works

CSS only: the entrance is @starting-style, the exit a transition on data-state, and the kit keeps the toast in the page until the exit has played. Dismiss it mid-entrance and it turns round from where it is. It is a status message: it is announced politely and never takes focus. Its lifetime is counted on the kit's clock and waits while the pointer or focus is on it. With reduced motion it fades and does not move. The region fills the bottom of its nearest positioned ancestor. Pass className="fixed" to pin it to the screen instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Toast`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ToastProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** A second, quieter line. */
  description?: string
  /** One button, such as Undo. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Milliseconds it stays before it leaves by itself. 0 keeps it until dismissed. */
  lifetime?: number
  /** The edge it comes from. */
  edge?: "bottom" | "top"
  className?: string
}
```

Defaults, when a prop is left out:

- `Toast`: `duration = 400`, `exitDuration = 200`, `easing = "ease"`, `lifetime = 4000`, `edge = "bottom"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 100 to 1000 in steps of 10. Default 400.
- `exitDuration` (Exit, ms): a number from 50 to 1000 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 400ms with `ease`. Starts from: its own height below, opacity 0. Why: Sonner's toast: 400ms on the CSS ease curve, from 100% of its height.
- **Exit**: 200ms with `ease`. Starts from: in place, opacity 1. Why: Sonner removes a toast 200ms after it is dismissed; half the entrance, since the person has already moved on.

The same timing, written as CSS, for reference:

```css
.toast {
  transition: translate 400ms ease, opacity 400ms ease;
}
@starting-style {
  .toast { translate: 0 100%; opacity: 0; }
}
/* Set data-state="closed", then remove it when the transition ends. */
.toast[data-state="closed"] {
  translate: 0 100%;
  opacity: 0;
  transition-duration: 200ms;
}
@media (prefers-reduced-motion: reduce) {
  .toast, .toast[data-state="closed"] { translate: none; transition-duration: 150ms; }
  @starting-style { .toast { translate: none; } }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It fades in and out in place, in 150ms at most, and does not slide.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Toast {...feel} open={open} onOpenChange={setOpen} title="Reminder sent" description={…} action={…} />
```

## Keyboard and screen readers

A polite status region that is always in the page, so the toast is announced when it arrives. It never takes focus; its buttons are reached with Tab. Its lifetime waits while the pointer or focus is on it.

## Done when

- The file exports `Toast` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
