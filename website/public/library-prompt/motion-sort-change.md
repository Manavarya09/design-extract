Build a React interface motion called `SortChange`: "Sort change".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-sort-change.json
```

It writes `components/motion/sort-change.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Sort a list another way and every row glides from where it was to where it now belongs, all together. The order changes at once; only transforms are animated.

## How it works

A list whose rows glide to their new places when its order changes. Give `items` in a new order and the page reorders at once; each row is put back where it was with a transform and travels to where it now belongs (FLIP, through the kit). Every row sets off together and arrives together: a sort is one change, so there is no stagger. Sort again mid-flight and each row sets off from where it is. Nothing in the layout is animated, and focus stays on whatever had it, which is usually the sort control. With reduced motion the rows are in their new order at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SortChange`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SortItem = {
  id: string
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type SortChangeProps = {
  /** The rows, in the order they should be shown. */
  items: SortItem[]
  /** Milliseconds for the rows to reach their new places. */
  duration?: number
  /** The curve, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SortChange`: `duration = 300`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Duration, ms): a number from 80 to 1000 in steps of 10. Default 300.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Rows travel**: 300ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: 300ms on the Material 3 standard curve, its medium duration for things that cross part of the screen and stay. No stagger: Material keeps stagger for first appearance, and a sort is one change.

The same timing, written as CSS, for reference:

```css
/* Give each row its own name and change the order inside a view
   transition: document.startViewTransition(() => sort()).
   Rows cannot be turned round mid-flight this way; FLIP can. */
.row { view-transition-name: var(--row); /* row-1, row-2, ... */ }
::view-transition-group(*) {
  animation-duration: 300ms;
  animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) { animation: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The rows are in their new order at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SortChange {...feel} items={items} label="Visits this morning" />
```

## Keyboard and screen readers

An ordered list, named, so a screen reader says each row's place. Focus stays on the sort button, which says whether it is pressed and which way it sorts. The new order is announced politely in the demo.

## Done when

- The file exports `SortChange` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
