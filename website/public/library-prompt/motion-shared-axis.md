Build a React interface motion called `SharedAxis`: "Shared axis".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-shared-axis.json
```

It writes `components/motion/shared-axis.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Steps of one flow slide 30px along the same axis: forward, the old step leaves left and the new arrives from the right; back, the reverse. The old fades out before the new fades in.

## How it works

The steps of one flow, each a short slide along the same axis: going forward the old step leaves to the left as the new one comes in from the right, and going back they swap sides. The two are never read together: the old step fades out in the first third and the new one fades in over the rest (a fade through), while both keep sliding. It is CSS transitions on translate and opacity, with @starting-style for the arrival, so going back mid-flight turns both steps round from where they are. With reduced motion nothing slides: the old step fades out and the new one fades in.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SharedAxis`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SharedAxisProps = {
  /** The step shown now, counted from 0. A larger number than before is forward. */
  step: number
  /** The content of the step shown now. */
  children: React.ReactNode
  /** Milliseconds for the whole change. */
  duration?: number
  /** Pixels each step travels. */
  distance?: number
  /** The curve of the slide, as CSS. */
  easing?: string
  /** x for steps side by side; y for moving up and down a level. */
  axis?: "x" | "y"
  /** The name of the changing region for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SharedAxis`: `duration = 300`, `distance = 30`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`, `axis = "x"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Duration, ms): a number from 100 to 1000 in steps of 10. Default 300.
- `distance` (Distance, px): a number from 0 to 80 in steps of 1. Default 30.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Slide**: 300ms with `cubic-bezier(0.2, 0, 0, 1)`. Starts from: opacity 0, $distance px to the side it comes from. Why: Material 3 shared axis: 30px along x for steps side by side, 300ms on the standard curve.
- **Fade through**: 210ms with `cubic-bezier(0, 0, 0, 1)`. Why: Material 3 fade through: the outgoing step is gone in the first 30% (90ms of 300) on standard accelerate, and the incoming one fades in over the rest on standard decelerate.

The same timing, written as CSS, for reference:

```css
/* Set --dir on .steps: 1 when going forward, -1 when going back. */
.steps { display: grid; }
.step {
  grid-area: 1 / 1;
  translate: calc(var(--dir) * -30px) 0;
  opacity: 0;
  transition:
    translate 300ms cubic-bezier(0.2, 0, 0, 1),
    opacity calc(300ms * 0.3) cubic-bezier(0.3, 0, 1, 1),
    display 300ms allow-discrete;
  display: none;
}
.step.is-current {
  display: block;
  translate: 0 0;
  opacity: 1;
  transition:
    translate 300ms cubic-bezier(0.2, 0, 0, 1),
    opacity calc(300ms * 0.7) cubic-bezier(0, 0, 0, 1) calc(300ms * 0.3);
}
@starting-style {
  .step.is-current { translate: calc(var(--dir) * 30px) 0; opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .step, .step.is-current { translate: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing slides: the old step fades out and the new one fades in, in under 150ms.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SharedAxis {...feel} step={step} label="Booking" className="mt-1">
```

## Keyboard and screen readers

The buttons that change the step sit outside the moving region and keep focus. The region is a named group that announces its new content politely; the step that is leaving is inert and hidden from screen readers.

## Done when

- The file exports `SharedAxis` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
