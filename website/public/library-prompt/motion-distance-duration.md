Build a React interface motion called `DistanceDuration`: "Distance-scaled duration".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-distance-duration.json
```

It writes `components/motion/distance-duration.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A longer move takes longer, but not in proportion: 100ms plus 0.3ms for every pixel, held between 150 and 500ms. Shown on a visit moved along the hours of a day.

## How it works

A wrapper for things that move by different amounts: a visit dragged one hour or five. Its children sit `at` steps of `distance` pixels from where the layout put them. When `at` changes, the time the move takes is worked out from how far it is: a base of 100ms, plus `rate` milliseconds for every pixel, held between `min` and `max`. A long move takes longer than a short one, but not in proportion, so short hops are not sluggish and long ones are not a blur. The move is one CSS transition on translate, so a new `at` mid-flight turns the children toward it from where they are. With reduced motion they are at the new place at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `distanceDuration`, `DistanceDuration`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DistanceDurationOptions = {
  /** Milliseconds added for every pixel travelled. */
  rate?: number
  /** Milliseconds every move starts with. */
  base?: number
  /** The shortest a move may take, in milliseconds. */
  min?: number
  /** The longest a move may take, in milliseconds. */
  max?: number
}

export type DistanceDurationProps = DistanceDurationOptions & {
  /** Where the children are, in steps of `distance`. 0 is where the layout put them. */
  at?: number
  /** One step, in pixels. */
  distance?: number
  /** The direction of travel. */
  axis?: "x" | "y"
  /** The curve, as CSS. It should ease at both ends. */
  easing?: string
  children?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `DistanceDuration`: `at = 0`, `distance = 120`, `axis = "x"`, `rate = 0.3`, `base = 100`, `min = 150`, `max = 500`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `rate` (Added per pixel, ms): a number from 0 to 1.5 in steps of 0.05. Default 0.3.
- `min` (Shortest, ms): a number from 50 to 300 in steps of 10. Default 150.
- `max` (Longest, ms): a number from 300 to 1000 in steps of 10. Default 500.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Shortest move**: 150ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Common practice: under about 150ms a move reads as a jump, so the shortest hops are held there.
- **Longest move**: 500ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Material's guidance that duration grows with the distance covered, but not in proportion; 500ms is Material's time for a full-screen move, and nothing in a page should take longer.

The same timing, written as CSS, for reference:

```css
/* Set --distance from script, as a plain number of pixels,
   just before you change where the element is. */
.moves {
  transition-property: translate;
  transition-timing-function: cubic-bezier(0.2, 0, 0, 1);
  transition-duration: clamp(
    150ms,
    calc(100ms + var(--distance, 0) * 0.3ms),
    500ms
  );
}
@media (prefers-reduced-motion: reduce) {
  .moves { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing travels: the visit is at the chosen hour at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DistanceDuration {...feel} at={hour} distance={step} className="absolute inset-y-1 left-1 flex w-[calc(20%-0.5rem)] items-center justify-center rounded-button bg-primary px-2 text-sm font-medium text-primary-foregrou…>
```

## Keyboard and screen readers

Each hour is a real button that says whether the visit is there, and focus stays on the one pressed while the visit moves. A polite status line says where the visit is now.

## Done when

- The file exports `distanceDuration`, `DistanceDuration` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
