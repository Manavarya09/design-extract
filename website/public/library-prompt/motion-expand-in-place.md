Build a React interface motion called `ExpandInPlace`: "Expand in place".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-expand-in-place.json
```

It writes `components/motion/expand-in-place.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card in a list opens to show its detail and the cards below glide out of the way on a spring. The layout changes at once; only transforms are animated.

## How it works

Nothing is animated in the layout: the page changes at once, each card is put back where it was with a transform, and a spring carries it to its new place (FLIP). The opened card stretches while its contents are scaled the other way, so the text keeps its shape. Open another card mid-flight and every card sets off again from where it is.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ExpandInPlace`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `card`, `card-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ExpandItem = {
  id: string
  title: string
  /** One line under the title. */
  line: string
  /** What the open card shows. */
  detail: React.ReactNode
  /** Something small before the title, such as initials. */
  lead?: React.ReactNode
}

export type ExpandInPlaceProps = {
  items: ExpandItem[]
  /** The open card's id, when you hold the state yourself. */
  value?: string | null
  onValueChange?: (id: string | null) => void
  /** The spring's stiffness. */
  stiffness?: number
  /** The spring's damping. At about 2 x the square root of the stiffness it stops overshooting. */
  damping?: number
  /** Milliseconds the detail waits before it fades in. */
  contentDelay?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `ExpandInPlace`: `stiffness = 322`, `damping = 32`, `contentDelay = 100`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 322.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 32.
- `contentDelay` (Detail waits, ms): a number from 0 to 400 in steps of 10. Default 100.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Cards**: a spring with stiffness 322 and damping 32. Why: A 0.35 second spring with a bounce of 0.1, the layout spring of expandable cards; Material would use its default spatial spring (700, ratio 0.9).
- **Detail**: 200ms with `ease-out`. Why: The detail fades in about 100ms after the card starts to open, so it is not read while it moves.

The same timing, written as CSS, for reference:

```css
/* CSS cannot move the neighbours without animating layout. Where it is
   supported, interpolate-size opens the card; the cards below follow. */
:root { interpolate-size: allow-keywords; }
.card-detail {
  height: 0;
  overflow: clip;
  opacity: 0;
  transition: height 483ms linear(0, 0.053, 0.171, 0.311, 0.451, 0.577, 0.683, 0.769, 0.836, 0.887, 0.924, 0.951, 0.97, 0.983, 0.991, 0.996, 0.999, 1.001, 1.002, 1.002, 1.002, 1.002, 1.001, 1.001, 1), opacity 200ms ease-out 100ms;
}
.card[open] .card-detail { height: auto; opacity: 1; }
@media (prefers-reduced-motion: reduce) {
  .card-detail { transition: opacity 200ms ease-out; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The card opens and the others take their new places at once; the detail still fades in.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ExpandInPlace {...feel} items={items} value={open} onValueChange={setOpen} />
```

## Keyboard and screen readers

Each card's heading is a button that says whether its detail is open, and the detail is a region named by it. Enter or Space toggles. Focus stays on the button while the cards move.

## Done when

- The file exports `ExpandInPlace` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
