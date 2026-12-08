Build a React interface motion called `SideDrawer`: "Side drawer".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-side-drawer.json
```

It writes `components/motion/side-drawer.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A navigation drawer slides in from the side on a decelerating curve and leaves in two thirds of the time on an accelerating one. CSS only.

## How it works

A navigation drawer that slides in from the side of the box it is in, over a scrim. It arrives on a decelerating curve, fast at first and settling late, and leaves in two thirds of the time on an accelerating one, so it is out of the way at once. CSS only: @starting-style gives the entrance, a transition on data-state the exit, and the kit keeps the drawer in the page until the exit has played. Close it mid-entrance and it turns round from where it is. With reduced motion the drawer does not slide; it fades in and out in 150ms. It fills its nearest positioned ancestor (give that overflow: clip). Pass className="fixed" to cover the screen instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SideDrawer`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SideDrawerProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The drawer's name, shown as its heading. */
  title: string
  children?: React.ReactNode
  /** The side it comes from. */
  side?: "left" | "right"
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve it arrives on, as CSS. A decelerating one. */
  easing?: string
  /** The curve it leaves on, as CSS. An accelerating one. */
  exitEasing?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SideDrawer`: `side = "left"`, `duration = 300`, `exitDuration = 200`, `easing = "cubic-bezier(0.05, 0.7, 0.1, 1)"`, `exitEasing = "cubic-bezier(0.3, 0, 0.8, 0.15)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 100 to 800 in steps of 10. Default 300.
- `easing` (Enter curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.05, 0.7, 0.1, 1)".
- `exitDuration` (Exit, ms): a number from 50 to 800 in steps of 10. Default 200.
- `exitEasing` (Exit curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.3, 0, 0.8, 0.15)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 300ms with `cubic-bezier(0.05, 0.7, 0.1, 1)`. Starts from: its own width off the edge. Why: Material 3: a navigation drawer arrives in 250 to 300ms on emphasized decelerate.
- **Exit**: 200ms with `cubic-bezier(0.3, 0, 0.8, 0.15)`. Starts from: in place. Why: Material 3: it leaves in 200ms on emphasized accelerate, two thirds of the entrance.

The same timing, written as CSS, for reference:

```css
.drawer {
  transition: translate 300ms cubic-bezier(0.05, 0.7, 0.1, 1);
}
@starting-style {
  .drawer { translate: -100% 0; }
}
/* Set data-state="closed", then remove it when the transition ends. */
.drawer[data-state="closed"] {
  translate: -100% 0;
  transition: translate 200ms cubic-bezier(0.3, 0, 0.8, 0.15);
}
.scrim { transition: opacity 300ms linear; }
@starting-style {
  .scrim { opacity: 0; }
}
.scrim[data-state="closed"] { opacity: 0; transition-duration: 200ms; }
@media (prefers-reduced-motion: reduce) {
  .drawer, .drawer[data-state="closed"] { translate: none; transition: opacity 150ms; }
  @starting-style { .drawer { translate: none; opacity: 0; } }
  .drawer[data-state="closed"] { opacity: 0; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The drawer does not slide: it fades in and out in place in 150ms.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SideDrawer {...feel} open={open} onOpenChange={setOpen} title="Harbor">
```

## Keyboard and screen readers

A modal dialog named by its heading. Focus moves into it when a person opens it, Tab stays inside, and Escape, the Close button or the page behind closes it and returns focus to the button that opened it.

## Done when

- The file exports `SideDrawer` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
