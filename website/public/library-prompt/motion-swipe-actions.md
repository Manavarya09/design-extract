Build a React interface motion called `SwipeActions`: "Swipe actions".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-swipe-actions.json
```

It writes `components/motion/swipe-actions.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A row follows a sideways drag to show its actions. Past a quarter of its width it snaps open; past 60% the first action takes over, and letting go does it. A spring does the snap.

## How it works

A row that slides aside to show what can be done with it. It follows the pointer sideways. Let go past a quarter of its width and it snaps open on its actions; drag on past 60% and the first action takes over the whole strip, and letting go there does it and closes the row. The snap is the kit's spring, held at the pointer's position while dragging and released at the pointer's speed, so there is no seam; a flick opens or closes it whatever the distance. Dragged the wrong way it resists. Swiping is never the only way. The actions are ordinary buttons that are always in the page: Tab to one and the row opens at once, with no motion, and closes again when focus leaves. On a touch screen the page still scrolls up and down over the row. With reduced motion the row still follows the pointer, since that is the person's own movement, and is open or closed at once when it is let go.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SwipeActions`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SwipeAction = {
  id: string
  label: string
  /** A small icon above the label. */
  icon?: React.ReactNode
  onAction: () => void
}

export type SwipeActionsProps = {
  /** What can be done with the row. The first is the one a full swipe does. */
  actions: SwipeAction[]
  /** The row itself. */
  children: React.ReactNode
  /** Whether the actions are showing, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** The spring's stiffness. Higher snaps quicker. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** The part of the row's width it must be dragged to snap open. */
  reveal?: number
  /** The part of the row's width past which letting go does the first action. */
  commit?: number
  /** The sideways speed, in pixels a millisecond, that counts as a flick. */
  velocity?: number
  /** The name of the group of actions for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SwipeActions`: `stiffness = 439`, `damping = 35.6`, `reveal = 0.25`, `commit = 0.6`, `velocity = 0.5`, `label = "Actions"`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.1. Default 35.6.
- `commit` (Commits past): a number from 0.4 to 0.9 in steps of 0.05. Default 0.6.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Snap**: a spring with stiffness 439 and damping 35.6. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, started at the pointer's speed. Showing the actions at a quarter and doing the first on a full swipe is the iOS Mail pattern; the action waits for release so it can be taken back.
- **First action takes over**: 100ms with `ease-out`. Why: Common practice: a 100ms change the moment the drag passes the commit point, quick enough to read as the row answering the finger.

The same timing, written as CSS, for reference:

```css
/* CSS cannot follow a pointer. Set --x from pointermove while dragging;
   on release set it to 0 or to minus the actions' width and let the spring run. */
.row-front {
  touch-action: pan-y;
  translate: var(--x, 0px) 0;
  transition: translate 425ms linear(0, 0.071, 0.222, 0.394, 0.555, 0.689, 0.793, 0.87, 0.924, 0.96, 0.982, 0.995, 1.002, 1.006, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1.001, 1);
}
.row-front[data-dragging] { transition: none; }
.row-actions { position: absolute; inset-block: 0; right: 0; display: flex; }
.row[data-armed] .row-actions > :not(:first-child) { opacity: 0; transition: opacity 100ms ease-out; }
@media (prefers-reduced-motion: reduce) {
  .row-front, .row-actions > * { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The row still follows the pointer, since that is the person's own movement. Let go and it is open or closed at once, with no spring.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SwipeActions {...feel} label={…} open={…} onOpenChange={…} actions={…} >
```

## Keyboard and screen readers

Swiping is never the only way. The actions are ordinary buttons in a named group, always in the page: Tab to one and the row opens at once with no motion, Enter or Space does the action, and the row closes when focus leaves. Vertical scrolling still works over the row on touch.

## Done when

- The file exports `SwipeActions` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
