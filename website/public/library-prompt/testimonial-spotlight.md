Build a React animated effect called `TestimonialSpotlight`: "Testimonial spotlight".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/testimonial-spotlight.json
```

It writes `components/effects/testimonial-spotlight.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

One customer quote at a time, set large with its words arriving in turn, a result beside it and a row of avatar tiles whose bar fills before the next.

## How it works

Under it, a row of avatar tiles: the active one stands raised with a thin bar filling for the time left before the next quote. Clicking a tile jumps to that quote. The rotation pauses while the section is pointed at, while anything in it has focus, while it is off screen, and with the pause button. All quotes share one grid cell, so the section keeps the height of the longest and nothing below it jumps. With reduced motion the quotes do not rotate on their own and every word is simply there.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TIDELINE_TESTIMONIALS`, `TestimonialSpotlight`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Testimonial = {
  quote: string
  name: string
  role: string
  company: string
  /** A result beside the quote, such as "61%". */
  metric?: string
  /** What the result measures, such as "faster mean time to resolve". */
  metricLabel?: string
}

export type TestimonialSpotlightProps = {
  /** The quotes, in order. */
  testimonials?: Testimonial[]
  /** Seconds each quote stays before the next. */
  interval?: number
  /** Words arrive one after another; off, the whole quote fades in. */
  wordReveal?: boolean
  /** How big the quote is set. */
  size?: "large" | "huge"
  /** Colour of the quote mark, the progress bar and the active tile. Any CSS colour. */
  accent?: string
  /** Show the customer's result beside the quote. */
  showMetric?: boolean
  /** The small heading above the quote. */
  heading?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `TestimonialSpotlight`: `testimonials = TIDELINE_TESTIMONIALS`, `interval = 7`, `wordReveal = true`, `size = "large"`, `accent = "var(--primary)"`, `showMetric = true`, `heading = "Customer stories"`

## Settings

Each of these is a prop, with this range and default:

- `interval` (Seconds per quote): a number from 3 to 15 in steps of 1. Default 7.
- `wordReveal` (Words arrive in turn): true or false. Default true.
- `size` (Quote size): one of "large", "huge". Default "large".
- `accent` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".
- `showMetric` (Show the customer's result): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TestimonialSpotlight {...props} />
```

## Keyboard and screen readers

Each quote is a figure with a blockquote and its author; screen readers get the whole sentence, not the arriving words. The tiles are named buttons that jump to a quote. Rotation pauses on hover, on focus, off screen and with the pause button, and changes are announced only when it is not rotating on its own. With reduced motion the quotes stay until a tile is chosen.

## Done when

- The file exports `TIDELINE_TESTIMONIALS`, `TestimonialSpotlight` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
