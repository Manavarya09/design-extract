Build a React interface motion called `RubberBand`: "Rubber band".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-rubber-band.json
```

It writes `components/motion/rubber-band.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Drag a list past its first or last row and it follows less and less, then springs back on release at the speed the pointer had. Thrown at an end, it runs over and settles.

## How it works

A list you drag up and down inside a window. Inside its limits it moves with the pointer, one for one, and coasts when thrown. Past the first or last row it still follows, but less and less the further it is pulled, so the limit can be felt before it is seen; on release a spring takes it back, starting at the speed the pointer had. A throw that reaches the end runs a little past it and settles. The position is one number on the kit's spring, held at the pointer while dragging. From the keyboard the arrow keys move a row at a time and the list gives a small nudge at either end. With reduced motion a drag still follows the pointer, and everything the spring would do happens at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `RubberBand`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RubberBandProps = {
  children?: React.ReactNode
  /** The name of the list for screen readers. */
  label?: string
  /** The spring that takes it back. Higher stiffness is quicker. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** How much of a pull past the limit is followed at first: 1 is all of it, 0.55 a little over half. */
  resistance?: number
  /** Pixels to hold the list past its top, as a finger would. 0 lets it go. For showing the effect without a drag. */
  pull?: number
  /** Pixels one press of an arrow key moves it. */
  step?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `RubberBand`: `label = "List"`, `stiffness = 439`, `damping = 42`, `resistance = 0.55`, `pull = 0`, `step = 56`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 42.
- `resistance` (Follows): a number from 0.1 to 1 in steps of 0.05. Default 0.55.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Spring back**: a spring with stiffness 439 and damping 42. Why: Apple's smooth spring (no bounce) at 0.3 seconds, started at the pointer's speed. The resistance is the factor of 0.55 that falls off with distance, the usual way to match iOS scrolling; Motion's dragElastic does the same job with 0.2 to 0.5.

The same timing, written as CSS, for reference:

```css
/* The resistance is arithmetic, not CSS. With d the pixels past the limit
   and h the height of the window, show the list at
     d * h * 0.55 / (h + 0.55 * d)
   and set that as --y from pointermove. On release set --y to 0. */
.list {
  translate: 0 var(--y, 0px);
  transition: translate 450ms linear(0, 0.064, 0.198, 0.348, 0.487, 0.606, 0.703, 0.779, 0.838, 0.882, 0.915, 0.939, 0.956, 0.969, 0.978, 0.984, 0.989, 0.992, 0.995, 0.996, 0.997, 0.998, 0.999, 1);
}
.list[data-dragging] { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .list { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): A drag still follows the pointer, resistance included. On release, and from the keys, the list is in its place at once with no spring.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<RubberBand {...feel} pull={pull} label="Today's visits" className="h-64 rounded-b-card">
```

## Keyboard and screen readers

A named group with one tab stop. Up and Down move a row, Page Up and Page Down a windowful, Home and End go to the ends; at an end the list gives a small nudge and stays. The wheel scrolls it. Focus never moves.

## Done when

- The file exports `RubberBand` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
