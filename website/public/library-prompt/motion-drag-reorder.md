Build a React interface motion called `DragReorder`: "Drag reorder".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-drag-reorder.json
```

It writes `components/motion/drag-reorder.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Press a row and it lifts, a little larger with a shadow. Drag it and the rows it passes spring out of its way; let go and it settles into its slot at the speed it had.

## How it works

A list you put in order by hand. Press a row and it lifts: it grows a little and a shadow layer fades in over it (the shadow itself is never animated). It follows the pointer; when it has covered half of a neighbour the two change places in the page at once, and the neighbour is carried to its new slot on a spring (FLIP, through the kit) while the picked row stays under the pointer. No drag library. From the keyboard: Tab to a row's handle, Space picks it up, the arrow keys move it, Space drops it, Escape puts it back, and each step is said aloud. On a touch screen only the handle drags, so the list still scrolls. A change of order from outside is shown the same way: the row that moved furthest is lifted, carried and set down. With reduced motion the row still follows the pointer, since that is the person's own movement; nothing lifts, and rows change places at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `DragReorder`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `card`, `card-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ReorderItem = {
  id: string
  /** The row's name, for the handle and the announcements. */
  label: string
  /** What the row shows beside its handle. */
  content: React.ReactNode
}

export type ReorderEvent = "picked" | "moved" | "dropped" | "cancelled"

export type DragReorderProps = {
  /** The rows, in order. */
  items: ReorderItem[]
  /** Called with the ids in their new order each time two rows change places. */
  onReorder: (ids: string[]) => void
  /** The spring's stiffness, for the rows that make way and for the drop. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** How large the picked row grows. 1 is no growth. */
  scale?: number
  /** The name of the list for screen readers. */
  label?: string
  /** What is said aloud at each step of a keyboard move. */
  describe?: (event: ReorderEvent, label: string, position: number, count: number) => string
  className?: string
}
```

Defaults, when a prop is left out:

- `DragReorder`: `stiffness = 439`, `damping = 35.6`, `scale = 1.03`, `describe = say`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.1. Default 35.6.
- `scale` (Lifts to): a number from 1 to 1.1 in steps of 0.005. Default 1.03.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Rows make way**: a spring with stiffness 439 and damping 35.6. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, as stiffness and damping: a spring because the picked row is under a finger, and its neighbours should answer at once.
- **Lift and drop**: a spring with stiffness 439 and damping 35.6. Starts from: scale $scale, shadow layer shown. Why: The same spring, started at the pointer's speed, so the drop settles in about 200ms. Growing to 1.02 or 1.03 with a shadow is the lift dnd-kit's sortable examples use.

The same timing, written as CSS, for reference:

```css
/* CSS cannot follow a pointer or reorder a list. It can do the lift,
   and the neighbours' move if you set --shift (in px) on each from script. */
.row {
  translate: 0 var(--shift, 0px);
  transition: translate 425ms linear(0, 0.071, 0.222, 0.394, 0.555, 0.689, 0.793, 0.87, 0.924, 0.96, 0.982, 0.995, 1.002, 1.006, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1.001, 1), scale 425ms linear(0, 0.071, 0.222, 0.394, 0.555, 0.689, 0.793, 0.87, 0.924, 0.96, 0.982, 0.995, 1.002, 1.006, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1.001, 1);
}
.row::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: 0 12px 28px rgb(0 0 0 / 0.25);
  opacity: 0;
  transition: opacity 150ms ease-out;
}
.row[data-dragging] { scale: 1.03; z-index: 1; transition: scale 425ms linear(0, 0.071, 0.222, 0.394, 0.555, 0.689, 0.793, 0.87, 0.924, 0.96, 0.982, 0.995, 1.002, 1.006, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1.001, 1); }
.row[data-dragging]::after { opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .row, .row::after { transition: none; }
  .row[data-dragging] { scale: 1; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The row still follows the pointer, since that is the person's own movement. Nothing lifts or springs: rows change places at once and a dropped row is in its slot at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DragReorder {...feel} items={items} onReorder={setOrder} label="Waiting list, in the order people are offered a slot" />
```

## Keyboard and screen readers

An ordered list. Each row has a handle button: Space or Enter picks the row up, the arrow keys move it, Space drops it, Escape puts it back, and every step is announced with the row's position. Focus stays on the handle. On touch only the handle drags, so the list scrolls.

## Done when

- The file exports `DragReorder` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
