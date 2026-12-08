Build a React interface motion called `StepProgress`: "Step progress".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-step-progress.json
```

It writes `components/motion/step-progress.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Moving on a step fills the line to the next marker in 300ms, and the marker pops as the line arrives. Going back is quicker: the marker and the line leave together.

## How it works

The steps of a short flow. Moving on fills the line to the next step from left to right, and when the line gets there the step's marker pops: a filled disc grows over the outline with a small overshoot. Going back is quicker and has no order: the disc and the line leave together. The line is scaled, not resized, and the sequence is two CSS transitions, the second delayed by the length of the first, so going back mid-fill turns the line round before the marker has moved. With reduced motion the line and the marker change at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `StepProgress`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StepProgressProps = {
  /** The steps' names, in order. */
  steps: string[]
  /** The current step, counted from 0. */
  value: number
  /** Milliseconds the line takes to fill. */
  duration?: number
  /** Milliseconds the marker's pop takes, once the line has arrived. */
  popDuration?: number
  /** Milliseconds to go back a step. Keep it under the fill. */
  exitDuration?: number
  /** The line's curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The name of the list for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `StepProgress`: `duration = 300`, `popDuration = 150`, `exitDuration = 150`, `easing = "ease-out"`, `label = "Progress"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Line, ms): a number from 50 to 1000 in steps of 10. Default 300.
- `popDuration` (Pop, ms): a number from 0 to 600 in steps of 10. Default 150.
- `exitDuration` (Back, ms): a number from 0 to 600 in steps of 10. Default 150.
- `easing` (Line curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Line fills**: 300ms with `ease-out`. Why: Common practice: 300ms ease-out, the large step on a 100, 150, 200, 300 scale, because the line covers the most distance on the screen.
- **Marker pops**: 150ms with `cubic-bezier(0.3, 1.4, 0.6, 1)`. Starts from: opacity 0, scale 0.5. Why: Common practice: a 150ms pop from half size with a small overshoot, held back until the line has arrived so cause comes before effect.
- **Going back**: 150ms with `ease-out`. Why: Leaving takes half the fill and has no sequence: the person has already moved on.

The same timing, written as CSS, for reference:

```css
/* Set data-on on a line when the step after it is reached, and on a marker when its step is. */
.line {
  transform-origin: left;
  scale: 0 1;
  transition: scale 150ms ease-out;
}
.line[data-on] { scale: 1 1; transition: scale 300ms ease-out; }
.marker {
  opacity: 0;
  scale: 0.5;
  transition: scale 150ms ease-out, opacity 150ms ease-out;
}
.marker[data-on] {
  opacity: 1;
  scale: 1;
  transition: scale 150ms cubic-bezier(0.3, 1.4, 0.6, 1) 300ms, opacity 150ms ease-out 300ms;
}
@media (prefers-reduced-motion: reduce) {
  .line, .marker, .line[data-on], .marker[data-on] { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The line is full and the marker is filled at once; nothing grows or pops.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<StepProgress {...feel} steps={STEPS} value={step} label="Booking steps" />
```

## Keyboard and screen readers

An ordered list named for the flow. The current step says it is the current step, and each step's name is read with done, now or to do. The line and the numbers are decoration. The buttons that move between steps are yours.

## Done when

- The file exports `StepProgress` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
