Build a React interface motion called `BottomSheet`: "Bottom sheet".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-bottom-sheet.json
```

It writes `components/motion/bottom-sheet.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A sheet rises from the bottom edge on a spring. Drag it by its header: thrown down or pulled past a quarter of its height it leaves, otherwise it springs back.

## How it works

A sheet that rises from the bottom edge of the box it is in, over a scrim. One spring carries it: opening, closing and letting go after a drag are the same motion, so it can be turned round at any moment and keeps the speed a finger gave it. Dragging the header moves the sheet with the pointer; on release it closes if it was thrown down faster than 0.4 px/ms or pulled past a quarter of its height, and springs back otherwise. Pulled upward it resists. Closing uses the spring at twice the stiffness, so leaving takes about 70% of arriving. With reduced motion the sheet is there at once with a short fade, and gone at once. It fills its nearest positioned ancestor (give that overflow: clip). Pass className="fixed" to cover the screen instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `BottomSheet`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BottomSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The sheet's name, shown as its heading. */
  title: string
  children?: React.ReactNode
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** The share of its height the sheet must be pulled past to close on release. */
  threshold?: number
  /** The downward speed, in pixels a millisecond, that closes it whatever the distance. */
  velocity?: number
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 42.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Sheet**: a spring with stiffness 439 and damping 42. Why: Apple's smooth spring (no bounce) at 0.3 seconds; it settles in about half a second, the length Vaul gives its sheet. Closing runs the same spring at twice the stiffness, about 70% of the time.
- **Release**: a spring with stiffness 439 and damping 42. Why: Vaul's thresholds: it closes when thrown down faster than 0.4 px/ms or pulled past 25% of its height, and springs back otherwise, starting at the finger's speed.

The same timing, written as CSS, for reference:

```css
/* The spring baked into linear(). It has a fixed length and cannot take
   a finger's speed; use the component where the sheet is dragged. */
.sheet {
  translate: 0 100%;
  transition: translate 450ms linear(0, 0.064, 0.198, 0.348, 0.487, 0.606, 0.703, 0.779, 0.838, 0.882, 0.915, 0.939, 0.956, 0.969, 0.978, 0.984, 0.989, 0.992, 0.995, 0.996, 0.997, 0.998, 0.999, 1), display 450ms allow-discrete;
}
.sheet[data-state="open"] { translate: 0 0; }
@starting-style {
  .sheet[data-state="open"] { translate: 0 100%; }
}
.sheet[data-state="closed"] { display: none; }
.sheet[data-dragging] { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .sheet { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The sheet is in place at once with a 150ms fade, and gone at once. A drag still moves it with the finger.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BottomSheet {...feel} open={open} onOpenChange={setOpen} title="Choose a new time">
```

## Keyboard and screen readers

A modal dialog named by its heading. Focus moves into it when a person opens it, Tab stays inside, and Escape, the Close button or the page behind closes it and returns focus to the button that opened it. Dragging is never the only way out.

## Done when

- The file exports `BottomSheet` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
