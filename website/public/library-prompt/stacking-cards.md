Build a React animated effect called `StackingCards`: "Stacking cards".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/stacking-cards.json
```

It writes `components/effects/stacking-cards.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Cards that pin near the top and pile up as you scroll; each one shrinks, fades and leans back a little as the next slides over it.

## How it works

Cards that pin near the top of whatever scrolls them and pile up. As the next card slides over, the one beneath shrinks a little, fades towards the page and can lean back, in step with the scrolling. With reduced motion, or when a card is too tall to pin whole, it is a plain list.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `StackingCards`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StackingCardsProps = {
  /** Where the first card pins, in pixels from the top of the scrolling area. */
  top?: number
  /** How much of each earlier card stays showing above the next, in pixels. */
  gap?: number
  /** How much a card shrinks for each card on top of it. 0.05 is five per cent. */
  scaleStep?: number
  /** How far a covered card fades towards the page, from 0 to 1. */
  dim?: number
  /** How far a covered card leans back, in degrees. 0 keeps it flat. */
  tilt?: number
  /** Space between cards before they pile up, in pixels. */
  spacing?: number
  /** The colour a covered card fades towards: the colour of the page behind. */
  dimColor?: string
  /** "ol" or "ul" make it a list, with each card a list item. */
  as?: "div" | "ol" | "ul"
  className?: string
  /** The cards. Each child is one card. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `StackingCards`: `top = 24`, `gap = 14`, `scaleStep = 0.05`, `dim = 0.45`, `tilt = 3`, `spacing = 32`, `dimColor = "var(--background)"`

## Settings

Each of these is a prop, with this range and default:

- `scaleStep` (Shrink for each card on top): a number from 0 to 0.12 in steps of 0.01. Default 0.05.
- `dim` (Fade when covered): a number from 0 to 0.9 in steps of 0.05. Default 0.45.
- `tilt` (Lean back, degrees): a number from 0 to 12 in steps of 1. Default 3.
- `gap` (Edge left showing, px): a number from 0 to 32 in steps of 2. Default 14.
- `top` (Distance from the top, px): a number from 0 to 64 in steps of 4. Default 24.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<StackingCards {...props} top={36} gap={…} spacing={56} className="pb-[116px]">
<StackingCards {...props} as="ol" className="mt-12 pb-16">
```

## Keyboard and screen readers

The cards are ordinary content in document order, read and tabbed through in that order; nothing is hidden from screen readers. Cards too tall to pin whole are not pinned. With reduced motion it is a plain vertical list: nothing pins, shrinks or fades.

## Done when

- The file exports `StackingCards` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
