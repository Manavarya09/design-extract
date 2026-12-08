Build a React interface motion called `ListRemove`: "List remove".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-list-remove.json
```

It writes `components/motion/list-remove.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A removed row fades where it was while the rows below glide up over it to close the gap. No height is animated, only transforms and opacity.

## How it works

Take an item out of `items` and its row stays just long enough to leave: it gives up its place in the layout at once and fades where it was, a touch smaller, while the rows below are put back where they were with a transform and travel up over it (FLIP, through the kit). Put the item back mid-flight and everything turns round from where it is. If focus was inside the row that left, it goes to the row that took its place, or the one above when it was the last, or the list itself when it was the only one: the keyboard is never left on nothing. With reduced motion the row goes and the others take its place at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ListRemove`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ListRemoveItem = {
  id: string
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type ListRemoveProps = {
  /** The rows that are there. Leave one out and it fades while the gap closes. */
  items: ListRemoveItem[]
  /** Something under the list, such as a count. It travels with the rows. */
  footer?: React.ReactNode
  /** Milliseconds for the gap to close. */
  duration?: number
  /** Milliseconds for the row to fade. */
  fadeDuration?: number
  /** The curve the rows travel on, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `ListRemove`: `duration = 200`, `fadeDuration = 120`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `fadeDuration` (Row fades, ms): a number from 40 to 600 in steps of 10. Default 120.
- `duration` (Gap closes, ms): a number from 80 to 800 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Row fades**: 120ms with `linear`. Starts from: opacity 1, scale 1. Why: Common practice: a leaving row fades in about 120ms, well inside the time the gap takes, because the person has already decided it should go.
- **Gap closes**: 200ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: 200ms is common practice for a gap closing: long enough to see where the rows went, short enough to do twenty times. The curve is Material 3 standard, its curve for things that move and stay.

The same timing, written as CSS, for reference:

```css
/* CSS alone has to animate the row's height. A grid row from 1fr to 0fr
   does it without knowing the height; the component avoids it with FLIP. */
.row {
  display: grid;
  grid-template-rows: 1fr;
  transition:
    grid-template-rows 200ms cubic-bezier(0.2, 0, 0, 1),
    opacity 120ms linear;
}
.row > * { overflow: hidden; min-height: 0; }
.row[data-gone] {
  grid-template-rows: 0fr;
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .row { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The row goes and the others take its place at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ListRemove {...feel} items={items} label="Waiting list" />
```

## Keyboard and screen readers

A plain list, named. The row that is leaving is inert. If focus was inside it, focus goes to the row that took its place, or the one above if it was the last, or the list itself if it was the only one. The count in the demo is a status line.

## Done when

- The file exports `ListRemove` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
