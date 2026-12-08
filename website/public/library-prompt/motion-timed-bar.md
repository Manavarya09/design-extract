Build a React interface motion called `TimedBar`: "Timed bar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-timed-bar.json
```

It writes `components/motion/timed-bar.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A thin bar along a toast's foot empties at a steady rate to show the time it has left, and stops while the pointer or focus is on the toast.

## How it works

A toast with a thin bar along its foot that shows how long it has left. The bar empties at a steady rate: it is a clock, and a clock that eased would lie about the time remaining. The bar is the timer, not a picture of one: the toast is dismissed when the bar's animation ends, so the two can never disagree. Pointing at the toast or moving focus into it pauses the bar where it is, and it carries on from there afterwards. The bar is one Web Animation on scale, run through the kit so slow motion reaches it; the toast itself arrives and leaves on CSS transitions. With reduced motion the bar does not shrink: it dims at the same steady rate, and the toast fades. The region fills the bottom of its nearest positioned ancestor. Pass className="fixed" to pin it to the screen instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `TimedBar`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `primary`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TimedBarProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** A second, quieter line. */
  description?: string
  /** One button, such as Undo. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds the toast stays, which is how long the bar takes to empty. */
  lifetime?: number
  /** The bar's thickness in pixels. */
  thickness?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `TimedBar`: `lifetime = 4000`, `thickness = 2`

## Settings

Each of these is a prop, with this range and default:

- `lifetime` (Lifetime, ms): a number from 1000 to 10000 in steps of 250. Default 4000.
- `thickness` (Bar, px): a number from 1 to 6 in steps of 1. Default 2.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Bar**: 4000ms with `linear`. Starts from: full width. Why: 4000ms is Sonner's default lifetime. Linear because the bar is a clock: an eased bar would misreport the time left.
- **Toast in**: 400ms with `ease`. Starts from: its own height below, opacity 0. Why: Sonner's toast: 400ms on the CSS ease curve.
- **Toast out**: 200ms with `ease`. Starts from: in place, opacity 1. Why: Sonner removes a toast 200ms after it is dismissed.

The same timing, written as CSS, for reference:

```css
.toast-bar {
  height: 2px;
  transform-origin: left;
  animation: toast-time 4000ms linear forwards;
}
/* Dismiss the toast on the bar's animationend event. */
.toast:is(:hover, :focus-within) .toast-bar { animation-play-state: paused; }
@keyframes toast-time {
  to { scale: 0 1; }
}
@media (prefers-reduced-motion: reduce) {
  @keyframes toast-time {
    to { opacity: 0.25; }
  }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The bar does not shrink: it dims at the same steady rate. The toast fades in and out in place.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TimedBar {...feel} open={…} onOpenChange={…} title="Visit cancelled" description={…} action={…} />
```

## Keyboard and screen readers

A polite status region that is always in the page, so the toast is announced. It never takes focus. The bar is decoration and hidden from screen readers; what matters is that the time stops while focus or the pointer is on the toast, so there is always time to reach Undo.

## Done when

- The file exports `TimedBar` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
