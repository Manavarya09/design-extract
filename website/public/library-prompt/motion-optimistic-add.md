Build a React interface motion called `OptimisticAdd`: "Optimistic add".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-optimistic-add.json
```

It writes `components/motion/optimistic-add.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A new row is in the list at once, dimmed, before the server answers. Confirmed, it firms up. Failed, it shakes its head, fades, and the gap closes.

## How it works

A list that shows a new item before the server has answered. The row is there at once, dimmed, and the rows below make room for it (FLIP, through the kit); nobody waits to see what they just did. Set its status to "confirmed" and it firms up to full strength. Set it to "failed" and it shakes its head, a short decaying wave played through the kit, and then onFailed is called so you can take it out; it fades and the gap closes. No height is animated. Each step is said politely through a status line. The shake only says "no": say what went wrong in words as well. With reduced motion the row appears and firms up with a short fade, the rows take their places at once, and a failure does not shake.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `OptimisticAdd`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type OptimisticStatus = "pending" | "confirmed" | "failed"

export type OptimisticItem = {
  id: string
  /** The row's name, for the announcements. */
  label: string
  /** Leave out for a row that was always there. */
  status?: OptimisticStatus
  /** The row: a card, a line, anything. */
  content: React.ReactNode
}

export type OptimisticAddProps = {
  items: OptimisticItem[]
  /** Called when a failed row has finished shaking: take it out of `items`. */
  onFailed?: (id: string) => void
  /** Something under the list, such as a count. It travels with the rows. */
  footer?: React.ReactNode
  /** Milliseconds for a row to firm up when it is confirmed. */
  duration?: number
  /** How strong a row is while it waits, from 0 to 1. */
  dim?: number
  /** Pixels the first swing of a failed row's shake travels. */
  distance?: number
  /** The name of the list for screen readers. */
  label?: string
  /** What is said when a row arrives, and when it fails. */
  announce?: (label: string, status: OptimisticStatus) => string
  className?: string
}
```

Defaults, when a prop is left out:

- `OptimisticAdd`: `duration = 150`, `dim = 0.6`, `distance = 6`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Firms up, ms): a number from 50 to 600 in steps of 10. Default 150.
- `dim` (Strength while waiting): a number from 0.2 to 0.9 in steps of 0.05. Default 0.6.
- `distance` (Shake, px): a number from 2 to 16 in steps of 1. Default 6.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Firms up**: 150ms with `ease-out`. Starts from: opacity $dim. Why: Common practice for optimistic interfaces: 0.6 while it waits and 150ms to full strength, quick because nothing has changed for the person, only for the server.
- **Rows make room**: 200ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: 200ms on the Material 3 standard curve, the same as any list insert: the row does not wait for the server to appear.
- **Failure shake**: 360ms with `linear`. Why: Common practice: four swings that die away in about a third of a second, long enough to be seen and too short to be a punishment. Then a 120ms fade while the gap closes.

The same timing, written as CSS, for reference:

```css
.row { transition: opacity 150ms ease-out; }
.row[data-status="pending"],
.row[data-status="failed"] { opacity: 0.6; }
@starting-style { .row { opacity: 0; } }
.row[data-status="failed"] { animation: no 360ms linear; }
@keyframes no {
  12% { translate: -6px 0; }
  37% { translate: calc(6px * 0.52) 0; }
  62% { translate: calc(6px * -0.27) 0; }
  87% { translate: calc(6px * 0.14) 0; }
  100% { translate: 0 0; }
}
@media (prefers-reduced-motion: reduce) {
  .row[data-status="failed"] { animation: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The row appears and firms up with a fade of 150ms or less. Nothing moves: the rows take their places at once and a failed row does not shake before it goes.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<OptimisticAdd {...feel} items={items} footer={footer} label="Waiting list" onFailed={…} />
```

## Keyboard and screen readers

A plain list, named. The new row is announced politely when it arrives and again if it fails, and it is marked busy while it waits. Focus stays on the control that added it. The shake is never the only sign: the demo says what failed in words under the list.

## Done when

- The file exports `OptimisticAdd` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
