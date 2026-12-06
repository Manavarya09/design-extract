Build a React interface motion called `EmphasizedPair`: "Emphasized pair".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Two curves for the few large arrivals: in on a slow-settling decelerate in 450ms, out on a sharp accelerate in 200ms. Shown on a marker and on a visit summary opening.

## How it works

A wrapper for the few large arrivals a product has: a visit opening, a summary taking over the page. It uses two curves, not one. The children arrive on an emphasized decelerate, which covers most of the distance in the first moments and then takes its time settling, so the arrival has weight. They leave on an emphasized accelerate in under half the time: a brief hesitation, then gone. Both are CSS transitions on translate and opacity, so turning `show` off mid-arrival turns the children round from where they are. With reduced motion nothing travels: a fading wrapper fades in place in 150ms or less, and one that does not fade is simply there.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type EmphasizedPairProps = {
  /** True: the children are home. False: they wait `distance` away. */
  show: boolean
  /** Milliseconds to arrive. 400 to 500 for something large. */
  duration?: number
  /** Milliseconds to leave. About 200. */
  exitDuration?: number
  /** The arriving curve, as CSS. */
  easing?: string
  /** The leaving curve, as CSS. */
  exitEasing?: string
  /** How far off the children wait: pixels, or any CSS length. */
  distance?: number | string
  /** The direction of travel. */
  axis?: "x" | "y"
  /** Fade as well as travel, and be hidden while away. */
  fade?: boolean
  children?: React.ReactNode
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (Arrive, ms): a number from 200 to 900 in steps of 10. Default 450.
- `exitDuration` (Leave, ms): a number from 80 to 600 in steps of 10. Default 200.
- `easing` (Arriving curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.05, 0.7, 0.1, 1)".
- `exitEasing` (Leaving curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.3, 0, 0.8, 0.15)".
- `distance` (Summary travels, px): a number from 0 to 120 in steps of 2. Default 48.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Arrive**: 450ms with `cubic-bezier(0.05, 0.7, 0.1, 1)`. Starts from: opacity 0, $distance pixels lower. Why: Material 3 emphasized decelerate, which Material pairs with 400 to 500ms for large arrivals.
- **Leave**: 200ms with `cubic-bezier(0.3, 0, 0.8, 0.15)`. Why: Material 3 emphasized accelerate at 200ms, Material's time for an emphasized exit.

The same timing, written as CSS, for reference:

```css
.hero {
  transition-property: translate, opacity;
  transition-duration: 450ms;
  transition-timing-function: cubic-bezier(0.05, 0.7, 0.1, 1);
}
.hero[data-state="away"] {
  opacity: 0;
  translate: 0 48px;
  transition-duration: 200ms;
  transition-timing-function: cubic-bezier(0.3, 0, 0.8, 0.15);
}
@media (prefers-reduced-motion: reduce) {
  .hero[data-state] {
    translate: none;
    transition: opacity 150ms linear;
  }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing travels. The summary fades in where it rests in 150ms or less, and the marker is at its new end at once.

## Keyboard and screen readers

The button says whether the summary is expanded and keeps focus while it arrives. The summary is hidden from the keyboard and from screen readers while it is away, and its buttons can be reached as soon as it starts to arrive.

## Done when

- The file exports `EmphasizedPair` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
