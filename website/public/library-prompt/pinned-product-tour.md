Build a React animated effect called `PinnedProductTour`: "Pinned product tour".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/pinned-product-tour.json
```

It writes `components/effects/pinned-product-tour.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A tour that holds still while the page scrolls: numbered steps with a filling progress line, and one product screen that changes state with a ring moving to each part.

## How it works

On the left, numbered steps: the current one is bright, opens to show its text and has a line that fills as you scroll through it; the others are dim. On the right, one product screen drawn in markup changes with each step, its panels fading, sliding or scaling into one another while a ring moves to the part of the screen the step is about. It follows whatever scrolls the page, a scrolling box included. Choosing a step scrolls to it. Below the md breakpoint it becomes a plain list of steps, each with its screen. With reduced motion the screen changes without moving.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `PinnedProductTour`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PinnedProductTourProps = {
  /** How many steps to show, 3 or 4. Three leaves out the deploy diff. */
  steps?: number
  /** How one screen gives way to the next. */
  transitionStyle?: "fade" | "slide" | "scale"
  /** Colour of the progress line, the ring and the accents on the screen. */
  color?: string
  /** Height of the part that holds still, in pixels. Never taller than the scrolling area. */
  pinHeight?: number
  eyebrow?: string
  heading?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `PinnedProductTour`: `steps = 4`, `transitionStyle = "slide"`, `color = "var(--primary)"`, `pinHeight = 560`, `eyebrow = "How it works"`, `heading = "From page to postmortem on one screen"`

## Settings

Each of these is a prop, with this range and default:

- `steps` (Steps): a number from 3 to 4 in steps of 1. Default 4.
- `transitionStyle` (Screen change): one of "fade", "slide", "scale". Default "slide".
- `color` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".
- `pinHeight` (Held height, px): a number from 420 to 720 in steps of 20. Default 560.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PinnedProductTour {...props} />
```

## Keyboard and screen readers

The steps are an ordered list of buttons with real text; the current one is marked as the current step, and choosing one scrolls to it. The drawn screen is decoration and hidden from screen readers. On phones every step is listed with its own screen. With reduced motion the screen changes without moving.

## Done when

- The file exports `PinnedProductTour` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
