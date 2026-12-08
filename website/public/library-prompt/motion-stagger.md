Build a React interface motion called `Stagger`: "Stagger".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-stagger.json
```

It writes `components/motion/stagger.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Rows of a list arrive one after another, 40ms apart, with the whole run capped near 300ms. They leave together. CSS only, shown on a waiting list.

## How it works

Each child becomes a list item that fades in and rises a few pixels, starting `stagger` milliseconds after the one before; the step shrinks for a long list so the last row never waits longer than `cap`. It is CSS only: the wait is a transition delay, the entrance comes from @starting-style, and "allow-discrete" on display keeps the rows in the page until they have left. Leaving is not staggered: every row goes at once, in three quarters of the time. Turning `show` off mid-arrival turns each row round from where it is. With reduced motion the rows fade in together, in place, in 150ms or less.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Stagger`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StaggerProps = {
  /** True: the rows are in. False: they are out of the page. */
  show: boolean
  /** Milliseconds between one row starting and the next. 30 to 50 reads as one gesture. */
  stagger?: number
  /** The longest the last row may wait, in milliseconds. */
  cap?: number
  /** Milliseconds each row takes to arrive. */
  duration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Pixels each row rises as it arrives. */
  distance?: number
  /** Classes for every row. */
  itemClassName?: string
  children?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `Stagger`: `stagger = 40`, `cap = 300`, `duration = 200`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `distance = 8`

## Settings

Each of these is a prop, with this range and default:

- `stagger` (Step, ms): a number from 0 to 120 in steps of 5. Default 40.
- `duration` (Each row, ms): a number from 80 to 600 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `distance` (Rises, px): a number from 0 to 32 in steps of 1. Default 8.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Each row**: 200ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, $distance pixels lower. Why: Common practice: steps of 30 to 50ms read as one gesture, and the run is capped near 300ms so a long list keeps nobody waiting. Each row arrives on Material 3 standard decelerate at 200ms.

The same timing, written as CSS, for reference:

```css
/* Set --i on each row: 0, 1, 2 and so on. */
.row {
  transition:
    opacity 200ms cubic-bezier(0, 0, 0, 1),
    translate 200ms cubic-bezier(0, 0, 0, 1);
  /* The wait stops growing at 300ms. */
  transition-delay: min(calc(var(--i) * 40ms), 300ms);
}
@starting-style {
  .row { opacity: 0; translate: 0 8px; }
}
@media (prefers-reduced-motion: reduce) {
  .row { transition: opacity 150ms linear; }
  @starting-style {
    .row { translate: none; }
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

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The rows fade in together where they rest, in 150ms or less. Nothing rises and nothing waits its turn.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Stagger {...feel} show={open} itemClassName="flex items-center gap-3 border-t border-border px-4 py-2.5">
```

## Keyboard and screen readers

A real list, in the page only while it is shown. The button says whether the list is expanded and keeps focus while the rows arrive; nothing waits on the motion to be read or reached.

## Done when

- The file exports `Stagger` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
