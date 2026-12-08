Build a React interface motion called `SelectionSweep`: "Selection sweep".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-selection-sweep.json
```

It writes `components/motion/selection-sweep.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Tick a row and a tint grows across it in a tenth of a second. With the first tick a bar of actions for the selection rises under the list; it leaves, faster, with the last.

## How it works

A list you tick rows in. A ticked row is tinted: the tint grows across it from the checkbox's side in a tenth of a second, quick enough to keep up with somebody ticking down a list. With the first tick a bar of actions for the selection rises into its place under the list, and leaves a little faster when the last tick goes. All of it is CSS transitions on transform and opacity, so ticking and unticking mid-flight turns each one round from where it is. The rows are labels around real checkboxes, with one above them that ticks or clears them all. The bar cannot be reached while it is hidden, and if it leaves while focus is inside it, focus goes to the first checkbox. With reduced motion the tint appears at once and the bar fades in place.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SelectionSweep`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SelectionItem = {
  id: string
  /** The row's name, for its checkbox. */
  label: string
  /** What the row shows beside its checkbox. */
  content: React.ReactNode
}

export type SelectionAction = {
  id: string
  label: string
  /** Called with the ids that are selected. */
  onAction: (ids: string[]) => void
}

export type SelectionSweepProps = {
  items: SelectionItem[]
  /** The ids of the selected rows, when you hold the state yourself. */
  selected?: string[]
  onSelectedChange?: (ids: string[]) => void
  /** What can be done with the selection. Clear is always there. */
  actions?: SelectionAction[]
  /** Milliseconds for the bar to rise. */
  duration?: number
  /** Milliseconds for the bar to leave. */
  exitDuration?: number
  /** The curve the bar rises on, as CSS. One that arrives gently. */
  easing?: string
  /** Milliseconds for the tint to cross a row. */
  tintDuration?: number
  /** The name of the list for screen readers. */
  label?: string
  /** What the count says, here and in the announcement. */
  count?: (selected: number, total: number) => string
  className?: string
}
```

Defaults, when a prop is left out:

- `SelectionSweep`: `actions = []`, `duration = 200`, `exitDuration = 150`, `easing = "cubic-bezier(0.05, 0.7, 0.1, 1)"`, `tintDuration = 100`, `count = (n) => `${n} selected``

## Settings

Each of these is a prop, with this range and default:

- `tintDuration` (Tint, ms): a number from 0 to 500 in steps of 10. Default 100.
- `duration` (Bar rises, ms): a number from 80 to 800 in steps of 10. Default 200.
- `exitDuration` (Bar leaves, ms): a number from 50 to 800 in steps of 10. Default 150.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.05, 0.7, 0.1, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Row tint**: 100ms with `ease-out`. Starts from: scaled to nothing across, opacity 0. Why: 100ms, the top of Material's shortest durations, which are for selection controls: it has to keep up with somebody ticking down a list.
- **Bar rises**: 200ms with `cubic-bezier(0.05, 0.7, 0.1, 1)`. Starts from: 16px below, opacity 0. Why: 200ms on Material 3 emphasized decelerate, its curve for things that arrive on screen.
- **Bar leaves**: 150ms with `cubic-bezier(0.3, 0, 0.8, 0.15)`. Starts from: in place, opacity 1. Why: Material 3 emphasized accelerate, its curve for things that leave, in three quarters of the entrance.

The same timing, written as CSS, for reference:

```css
.row { position: relative; }
.row::before {
  content: "";
  position: absolute;
  inset: 0;
  background: color-mix(in oklab, var(--primary) 15%, transparent);
  transform-origin: left;
  scale: 0 1;
  opacity: 0;
  transition: scale 100ms ease-out, opacity 100ms ease-out;
}
.row:has(:checked)::before { scale: 1 1; opacity: 1; }
.bulk-bar {
  translate: 0 16px;
  opacity: 0;
  transition: translate 150ms cubic-bezier(0.3, 0, 0.8, 0.15), opacity 150ms cubic-bezier(0.3, 0, 0.8, 0.15);
}
.list:has(:checked) ~ .bulk-bar {
  translate: 0 0;
  opacity: 1;
  transition-duration: 200ms;
  transition-timing-function: cubic-bezier(0.05, 0.7, 0.1, 1);
}
@media (prefers-reduced-motion: reduce) {
  .row::before { transition: none; }
  .bulk-bar { translate: 0 0; transition: opacity 150ms; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The tint appears at once. The bar fades in and out in place, in 150ms or less, and does not move.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SelectionSweep {...feel} items={items} selected={selected} onSelectedChange={setSelected} label="Visits this morning" actions={[ { id: "in", label: "Check in", onAction: (ids) => { setArrived((list) => done(list, ids…>
```

## Keyboard and screen readers

Each row is a label around a real checkbox, and one above ticks or clears them all, showing a dash when only some are ticked. The bar is a toolbar that cannot be reached while hidden; the count is announced politely. If the bar leaves with focus inside, focus goes to the first checkbox.

## Done when

- The file exports `SelectionSweep` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
