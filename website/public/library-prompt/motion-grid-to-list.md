Build a React interface motion called `GridToList`: "Grid to list".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-grid-to-list.json
```

It writes `components/motion/grid-to-list.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Tiles become rows when the view changes: each item travels to its new place and size on a spring, one just after the other, and its contents find their new spots inside it.

## How it works

A set of items that can be laid out as a grid of tiles or as a list of rows. When the view changes the page takes the new layout at once; each item is put back where it was with a transform and a spring carries it to its new place and size, one a few milliseconds after the other (FLIP). The contents of an item are scaled the other way so text never stretches, and anything inside marked data-flip-part travels to its own new spot within the item. Switch again mid-flight and every item turns round together from where it is, at the speed it has. With reduced motion the view changes at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `GridToList`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `card`, `card-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type GridToListProps = {
  /** The layout now. */
  view: "grid" | "list"
  /**
   * The items, each with a key. Lay each one out for the view yourself; mark
   * the pieces that change place inside it with data-flip-part="a name".
   */
  children: React.ReactNode
  /** Columns in the grid view. */
  columns?: number
  /** The spring's stiffness. */
  stiffness?: number
  /** The spring's damping. */
  damping?: number
  /** Milliseconds between one item setting off and the next. */
  stagger?: number
  /** Each item's surface: border, background, corners. */
  itemClassName?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `GridToList`: `columns = 2`, `stiffness = 322`, `damping = 32`, `stagger = 18`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 322.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 32.
- `stagger` (Stagger, ms): a number from 0 to 80 in steps of 1. Default 18.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Each item**: a spring with stiffness 322 and damping 32. Why: A 0.35 second spring with a bounce of 0.1, the layout spring used for cards that change size (Material would use its default spatial spring: 700, ratio 0.9). The step between items is common practice: 15 to 20ms reads as an order without making the last item late, and the whole run is capped at 240ms.

The same timing, written as CSS, for reference:

```css
/* CSS cannot carry an item from one layout to another by itself. The View
   Transitions API can: name each item, then switch the class inside
   document.startViewTransition(() => list.classList.toggle("is-list")). */
.item { view-transition-name: var(--name); /* a name of its own, set inline */ }
::view-transition-group(*) {
  animation-duration: 483ms;
  animation-timing-function: linear(0, 0.053, 0.171, 0.311, 0.451, 0.577, 0.683, 0.769, 0.836, 0.887, 0.924, 0.951, 0.97, 0.983, 0.991, 0.996, 0.999, 1.001, 1.002, 1.002, 1.002, 1.002, 1.001, 1.001, 1);
  /* --i is the item's position, set on the item and read here */
  animation-delay: calc(var(--i, 0) * 18ms);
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

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The view changes at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<GridToList {...feel} view={view}>
```

## Keyboard and screen readers

The items are a list in the same order in both views, so nothing changes for a screen reader. The view switch is a radio group: the arrow keys choose, and focus stays on it while the items move.

## Done when

- The file exports `GridToList` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
