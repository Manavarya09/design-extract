Build a React interface motion called `ProgressBar`: "Progress bar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A bar that eases toward each new value instead of jumping. Only a scale along x is animated, a value that arrives mid-flight redirects it, and it never travels backwards.

## How it works

A bar that eases toward each new value instead of jumping to it. The fill is as wide as the track and is scaled along x from its left edge, so only a transform is animated; a value that arrives mid-flight turns the same transition toward the new place. The bar never travels backwards: a lower value is ignored, and a value of 0 starts a new job, which puts the bar back at the start at once. It is a progressbar with its values, so screen readers hear the numbers. With reduced motion the fill is at each new value at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ProgressBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** How far along, from 0 to max. */
  value: number
  /** The value that means finished. */
  max?: number
  /** The bar's name for screen readers. */
  label: string
  /** The value in words, such as "2 of 5 forms", when a percentage would not say enough. */
  valueText?: string
  /** Milliseconds the bar takes to reach each new value. */
  duration?: number
  /** The curve, as CSS. An ease-out: it should set off at once. */
  easing?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (Each update, ms): a number from 0 to 1200 in steps of 10. Default 250.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Each update**: 250ms with `ease-out`. Why: Common practice: 200 to 300ms with an ease-out. Long enough to see the bar travel, short enough to be over before the next update arrives.

The same timing, written as CSS, for reference:

```css
/* <div class="bar" role="progressbar" aria-valuenow="40" style="--progress: 0.4"> */
.bar { height: 8px; overflow: hidden; border-radius: 999px; }
.bar > .fill {
  width: 100%; height: 100%;
  transform-origin: left;
  transform: scaleX(var(--progress));
  transition: transform 250ms ease-out;
}
@media (prefers-reduced-motion: reduce) {
  .bar > .fill { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The bar is at each new value at once.

## Keyboard and screen readers

A progressbar with a name, a minimum, a maximum and the value now, plus the value in words where a percentage is not enough. It takes no focus; the button that advances the work keeps it.

## Done when

- The file exports `ProgressBar` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
