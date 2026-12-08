Build a React animated effect called `BeforeAfterSlider`: "Before and after slider".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/before-after-slider.json
```

It writes `components/effects/before-after-slider.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A wide comparison split by a draggable handle: a noisy alert inbox on one side, the same minutes as one calm incident on the other. It sways once to show it moves.

## How it works

A heading, a line of text and a wide comparison: a noisy alert inbox on the left of a handle, the same morning as one calm incident on the right. Drag anywhere on the picture, or focus the handle and use the arrow keys (Shift for bigger steps, Home and End for the ends). The first time it is seen the handle sways once, gently, to say it can move. With reduced motion it does not sway.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `BeforeAfterSlider`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BeforeAfterSliderProps = {
  /** Where the handle starts, as a percentage of the width from the left. */
  start?: number
  /** Sway the handle once, gently, the first time the comparison is seen. */
  hint?: boolean
  /** The look of the handle. */
  handle?: "line" | "pill"
  /** The colour of the handle and the calm side's highlights. Any CSS colour. */
  accent?: string
  /** Show "Before Tideline" and "With Tideline" over the two sides. */
  labels?: boolean
  /** Extra classes for the comparison box, for example a different height. */
  frameClassName?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `BeforeAfterSlider`: `start = 50`, `hint = true`, `handle = "line"`, `accent = "var(--primary)"`, `labels = true`

## Settings

Each of these is a prop, with this range and default:

- `start` (Starting position, %): a number from 10 to 90 in steps of 1. Default 50.
- `hint` (Sway once when seen): true or false. Default true.
- `handle` (Handle): one of "line", "pill". Default "line".
- `accent` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".
- `labels` (Labels): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BeforeAfterSlider {...props} className="py-6 sm:py-6" frameClassName="mt-6 h-[27.5rem] sm:mt-6 sm:h-[27.5rem]" />
<BeforeAfterSlider {...props} />
```

## Keyboard and screen readers

The handle is a slider with a name and its value read out; arrow keys move it, Shift for bigger steps, Home and End jump to the ends. Both sides stay in the reading order as named groups. With reduced motion it does not sway.

## Done when

- The file exports `BeforeAfterSlider` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
