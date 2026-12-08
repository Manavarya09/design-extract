Build a React interface motion called `SegmentedPill`: "Segmented pill".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-segmented-pill.json
```

It writes `components/motion/segmented-pill.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A segmented control whose thumb slides to the chosen segment on a spring. Choose again mid-flight and it turns from where it is, keeping its speed.

## How it works

The spring is a real one, not a baked curve: choose another segment while the thumb is still travelling and it turns toward the new one from where it is, at the speed it has, with no restart. The thumb is one layer cut to shape with clip-path, so nothing but clip-path and colour is animated.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SegmentedPill`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SegmentedPillProps = {
  /** The segments, in order. */
  options?: string[]
  /** The chosen segment's position, when you hold the state yourself. */
  value?: number
  /** The segment chosen at the start, when you do not. */
  defaultValue?: number
  onValueChange?: (index: number) => void
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** The name of the control for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SegmentedPill`: `options = ["Day", "Week", "Month"]`, `defaultValue = 0`, `stiffness = 439`, `damping = 36`, `label = "View"`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 36.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Thumb**: a spring with stiffness 439 and damping 36. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, as stiffness and damping.

The same timing, written as CSS, for reference:

```css
/* A spring baked into linear(). It has a fixed length and loses its
   speed when interrupted; use the component for the real thing. */
.thumb {
  transition: translate 425ms linear(0, 0.071, 0.221, 0.392, 0.551, 0.684, 0.788, 0.865, 0.919, 0.955, 0.978, 0.992, 1, 1.004, 1.005, 1.005, 1.004, 1.004, 1.003, 1.002, 1.001, 1);
}
@media (prefers-reduced-motion: reduce) {
  .thumb { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The thumb is at the chosen segment at once; the label colours change with no fade.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SegmentedPill {...feel} options={VIEWS} value={view} onValueChange={setView} label="Diary view" />
```

## Keyboard and screen readers

A radio group: one tab stop, the arrow keys move and choose, Home and End jump to the ends, and each segment says whether it is chosen. The thumb is decoration and hidden from screen readers.

## Done when

- The file exports `SegmentedPill` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
