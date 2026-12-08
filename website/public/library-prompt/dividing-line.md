Build a React animated effect called `DividingLine`: "Dividing line".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/dividing-line.json
```

It writes `components/effects/dividing-line.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A row of two-faced cards travels past a fixed, lit line: left of the line each card shows one face, right of it the other, changing over where the line cuts.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. Every card has two faces that share one frame: left of the line you see the first face, right of it the second, so each card changes over exactly where the line cuts it. The row runs by itself and can be dragged, swiped or scrolled by keyboard.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `DividingLine`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `card`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DividingLineItem = {
  /** The face shown left of the line. */
  left: React.ReactNode
  /** The face shown right of the line. */
  right: React.ReactNode
  /** A line of text under the card. */
  caption?: React.ReactNode
}

export type DividingLineProps = {
  /** The cards. Each has a left face, a right face and an optional caption. */
  items?: DividingLineItem[]
  /** How fast the row travels by itself, in pixels a second. 0 leaves it to the reader. */
  speed?: number
  /** Which way the row travels. */
  direction?: "left" | "right"
  /** Where the line stands across the width, from 0 (left edge) to 1 (right edge). */
  linePosition?: number
  /** Width of a card in pixels. Narrow screens get a narrower card. */
  cardWidth?: number
  /** Height of a card in pixels. */
  cardHeight?: number
  /** Space between cards in pixels. */
  gap?: number
  /** How far every second card is dropped, in pixels. */
  stagger?: number
  /** Colour of the line. Any CSS colour. */
  lineColor?: string
  /** The word on the left of the line. */
  leftLabel?: string
  /** The word on the right of the line. */
  rightLabel?: string
  /** Hold the row still while the pointer is over it. */
  pauseOnHover?: boolean
  /** What a screen reader calls the row. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `DividingLine`: `items = sampleItems`, `speed = 55`, `direction = "left"`, `linePosition = 0.5`, `cardWidth = 300`, `cardHeight = 350`, `gap = 28`, `stagger = 28`, `lineColor = "var(--ring)"`, `leftLabel = "How it felt"`, `rightLabel = "What was counted"`, `pauseOnHover = true`, `label = "Cards with two faces. Scroll sideways to move them past the line."`

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed, px a second): a number from 0 to 240 in steps of 5. Default 55.
- `direction` (Travels): one of "left", "right". Default "left".
- `linePosition` (Line position): a number from 0.2 to 0.8 in steps of 0.05. Default 0.5.
- `cardWidth` (Card width, px): a number from 240 to 380 in steps of 10. Default 300.
- `gap` (Space between cards, px): a number from 8 to 64 in steps of 2. Default 28.
- `stagger` (Drop of every second card, px): a number from 0 to 60 in steps of 2. Default 28.
- `lineColor` (Line colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DividingLine {...props} cardHeight={400} cardWidth={…} pauseOnHover={false} />
<DividingLine {...props} className="mt-10" />
```

## Keyboard and screen readers

The row is a labelled region that takes focus and scrolls sideways with the arrow keys; both faces of every card are read, and the repeated copies are hidden from screen readers. The row stops while it has focus or is held. With reduced motion it does not travel: it starts with the line through the first card and moves only when scrolled.

## Done when

- The file exports `DividingLine` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
