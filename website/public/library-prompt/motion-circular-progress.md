Build a React interface motion called `CircularProgress`: "Circular progress".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-circular-progress.json
```

It writes `components/motion/circular-progress.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A ring that fills toward each new value in 300ms. The arc is one stroke-dashoffset transition, so an update that arrives mid-flight redirects it; the number in the middle changes at once.

## How it works

The arc is one circle whose path length is called 1, so the part that is drawn is simply the value as a fraction; a change in it is a CSS transition on stroke-dashoffset, and a value that arrives mid-flight redirects the same transition. Whatever you put inside (a count, a percentage) sits in the middle and changes at once. It is a progressbar with its values. With reduced motion the arc is at each new value at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `CircularProgress`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CircularProgressProps = Omit<React.ComponentProps<"div">, "role"> & {
  /** How far along, from 0 to max. */
  value: number
  /** The value that means finished. */
  max?: number
  /** The ring's name for screen readers. */
  label: string
  /** The value in words, such as "4 of 6 checked in". */
  valueText?: string
  /** Milliseconds the arc takes to reach each new value. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
  /** The ring's width and height in pixels. */
  size?: number
  /** The stroke's width in pixels. */
  thickness?: number
}
```

Defaults, when a prop is left out:

- `CircularProgress`: `max = 100`, `duration = 300`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`, `size = 88`, `thickness = 8`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Each update, ms): a number from 0 to 1200 in steps of 10. Default 300.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".
- `thickness` (Stroke, px): a number from 2 to 14 in steps of 1. Default 8.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Each update**: 300ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Common practice, as in Material 3's circular progress indicator: about 300ms for each update, on the Material 3 standard curve.

The same timing, written as CSS, for reference:

```css
/* <circle class="arc" pathLength="1" style="--progress: 0.4"> inside an svg */
svg { rotate: -90deg; } /* start at the top */
.arc {
  fill: none;
  stroke-width: 8px;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: calc(1 - var(--progress));
  transition: stroke-dashoffset 300ms cubic-bezier(0.2, 0, 0, 1);
}
@media (prefers-reduced-motion: reduce) {
  .arc { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The arc is at each new value at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CircularProgress {...feel} value={here} max={total} label="Patients checked in" valueText={words}>
```

## Keyboard and screen readers

A progressbar with a name, a minimum, a maximum and the value now, plus the value in words. The drawing is hidden from screen readers and the count in the middle is plain text. It takes no focus.

## Done when

- The file exports `CircularProgress` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
