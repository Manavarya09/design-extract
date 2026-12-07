Build a React interface motion called `LayoutShift`: "Layout shift".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

When one thing changes size, its siblings glide to their new places on a spring instead of jumping. The layout changes at once; only transforms are animated.

## How it works

A container whose marked children glide to their new places when the layout animated. The page changes at once, each child marked data-flip is put back where it was with a transform, and a spring carries it home (FLIP). A child that changed size stretches while whatever it marks data-flip-counter is scaled the other way, so text keeps its shape. Change the layout again mid-flight and every child sets off from where it is, at the speed it has. With reduced motion everything is in its new place at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LayoutShiftProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /**
   * Anything. Give each element that should glide data-flip="a name of its
   * own"; inside one that changes size, wrap the contents in an element
   * marked data-flip-counter.
   */
  children: React.ReactNode
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. At about 2 x the square root of the stiffness it stops overshooting. */
  damping?: number
}
```

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.1. Default 41.9.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Siblings**: a spring with stiffness 439 and damping 41.9. Why: Apple's smooth spring (bounce 0) at 0.3 seconds, as stiffness and damping: a layout change should settle without overshoot. Motion's layout animations use the same first, last, invert, play method.

The same timing, written as CSS, for reference:

```css
/* CSS cannot glide siblings by itself. The View Transitions API can:
   name each item, then change the page inside
   document.startViewTransition(() => update()). */
.chip { view-transition-name: var(--name); /* a name of its own, set inline */ }
::view-transition-group(*) {
  animation-duration: 442ms;
  animation-timing-function: linear(0, 0.067, 0.206, 0.36, 0.501, 0.621, 0.718, 0.792, 0.849, 0.891, 0.922, 0.945, 0.961, 0.973, 0.981, 0.987, 0.991, 0.994, 0.996, 0.997, 0.998, 0.999, 1);
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) { animation: none !important; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Everything is in its new place at once.

## Keyboard and screen readers

Nothing is added for the motion: the children keep their own roles and order, and here each filter is a button that says whether it is pressed. Focus stays on the control that was used while it moves.

## Done when

- The file exports `LayoutShift` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
