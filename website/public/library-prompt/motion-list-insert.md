Build a React interface motion called `ListInsert`: "List insert".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-list-insert.json
```

It writes `components/motion/list-insert.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A new row takes its place in a list: the rows below glide down to make room, then the row fades in. No height is animated, only transforms and opacity.

## How it works

A list where a new row opens its own space and then fades in. Add an item to `items` and the row takes its place in the layout at once; the rows below are put back where they were with a transform and travel down to make room (FLIP, through the kit), and the new row fades in once most of the space is there. Take the item out again and the row fades quickly while the gap closes; put it back mid-flight and everything turns round from where it is. The rows the page opens with are simply there. Each new row is announced politely through a status line. With reduced motion the space opens at once and the row fades in, in 150ms or less.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ListInsert`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ListInsertItem = {
  id: string
  /** The row's name, for the announcement. */
  label: string
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type ListInsertProps = {
  /** The rows that are there. Add one and it opens its space and fades in. */
  items: ListInsertItem[]
  /** Something under the list, such as a count. It travels with the rows. */
  footer?: React.ReactNode
  /** Milliseconds for the rows below to make room. */
  duration?: number
  /** Milliseconds for the new row to fade in. */
  fadeDuration?: number
  /** Milliseconds the new row waits before it fades in, while the space opens. */
  delay?: number
  /** The curve the rows travel on, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  /** What is said when a row arrives. */
  announce?: (label: string) => string
  className?: string
}
```

Defaults, when a prop is left out:

- `ListInsert`: `duration = 200`, `fadeDuration = 150`, `delay = 100`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`, `announce = (name) => `${name} added``

## Settings

Each of these is a prop, with this range and default:

- `duration` (Rows move, ms): a number from 80 to 800 in steps of 10. Default 200.
- `fadeDuration` (Row fades, ms): a number from 50 to 600 in steps of 10. Default 150.
- `delay` (Fade waits, ms): a number from 0 to 400 in steps of 10. Default 100.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Rows make room**: 200ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: 200ms for the space to open is common practice: long enough to see where the rows went, short enough to repeat. The curve is Material 3 standard, its curve for things that move and stay.
- **Row fades in**: 150ms with `ease-out`. Starts from: opacity 0. Why: Common practice: space first, then a 150ms fade. It waits 100ms, so the whole insert is over in 250ms, the length AutoAnimate uses for a list change.

The same timing, written as CSS, for reference:

```css
/* CSS alone has to animate the row's height. A grid row from 0fr to 1fr
   does it without knowing the height; the component avoids it with FLIP. */
.row {
  display: grid;
  grid-template-rows: 1fr;
  transition:
    grid-template-rows 200ms cubic-bezier(0.2, 0, 0, 1),
    opacity 150ms ease-out 100ms;
}
.row > * { overflow: hidden; min-height: 0; }
@starting-style {
  .row { grid-template-rows: 0fr; opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .row { transition: opacity 150ms ease-out; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The space opens at once and the row fades in, in 150ms or less. Nothing moves.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ListInsert {...feel} items={items} label="Visits this morning" />
```

## Keyboard and screen readers

A plain list, named. Each new row is announced politely through a status line, and focus stays on the control that added it. A row that is leaving is inert, so it cannot be pressed or focused.

## Done when

- The file exports `ListInsert` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
