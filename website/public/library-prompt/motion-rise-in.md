Build a React interface motion called `RiseIn`: "Staggered rise".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A row of cards arrives in turn: each rises into place and fades in a beat after the one before, on a long ease-out. They leave together, quickly.

## How it works

A row of things arrives in turn: each rises a short way into place and fades in, a beat after the one before, on a long ease-out. The fade is over in the first half of the rise, so nothing is seen through for long. They leave together and quickly, sinking a little as they fade. Only translate and opacity are animated, in CSS transitions. With reduced motion they fade together and do not move.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RiseInProps = {
  /** Whether the children are shown. */
  show: boolean
  /** Each child is wrapped, and rises in turn. */
  children: React.ReactNode
  /** Milliseconds each one takes to rise. */
  duration?: number
  /** Milliseconds they take to leave, together. */
  exitDuration?: number
  /** Milliseconds between one setting off and the next. */
  stagger?: number
  /** How far each one rises, in pixels at the default text size. */
  distance?: number
  /** The curve of the rise, as CSS. */
  easing?: string
  /** Lays the children out: a grid or a flex row. */
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (Rise, ms): a number from 300 to 2400 in steps of 50. Default 1000.
- `exitDuration` (Leave, ms): a number from 100 to 1000 in steps of 50. Default 350.
- `stagger` (Between cards, ms): a number from 0 to 400 in steps of 10. Default 110.
- `distance` (Rises, px): a number from 0 to 160 in steps of 4. Default 48.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.16, 1, 0.3, 1)".

## The feel, in numbers

It is set off by arriving on the page. Hold to these values; they are the point of the piece.

- **Each one rises**: 1000ms with `cubic-bezier(0.16, 1, 0.3, 1)`. Starts from: below its place and clear; the fade is over in half the time. Why: Common practice for the first row of a shop page: about a second on an exponential ease-out, a tenth of a second apart, so the eye is led across the row.
- **They leave**: 350ms with `cubic-bezier(0.5, 0, 0.9, 0.3)`. Starts from: at rest. Why: A third of the arrival, all together: leaving is not a show.

The same timing, written as CSS, for reference:

```css
/* Each card: style="--i: 0", "--i: 1", ... */
.card {
  translate: 0 48px;
  opacity: 0;
  transition: translate 350ms cubic-bezier(0.5, 0, 0.9, 0.3), opacity 350ms linear;
}
.shown .card {
  translate: 0 0;
  opacity: 1;
  transition: translate 1000ms cubic-bezier(0.16, 1, 0.3, 1), opacity calc(1000ms / 2) linear;
  transition-delay: calc(var(--i) * 110ms);
}
@media (prefers-reduced-motion: reduce) {
  .card, .shown .card { translate: none; transition: opacity 150ms linear; transition-delay: 0s; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It plays when it arrives; nothing else on the page moves by itself.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The children fade in and out together in 150ms and do not move.

## Keyboard and screen readers

It wraps each child and adds no role. While the children are away they are inert, so nothing unseen can be reached. Nothing takes focus.

## Done when

- The file exports `RiseIn` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
