Build a React interface motion called `Pop`: "Pop".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-pop.json
```

It writes `components/motion/pop.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A count badge appears with some life: it grows from half size on a bouncy spring, passes full size and settles. It leaves quicker, with no bounce.

## How it works

It leaves without the bounce, on a stiffer spring that does not overshoot. The spring is the kit's, a real one: hide the badge while it is still arriving and it turns back from where it is, at the speed it has. For small things only; a bounce on a panel looks like a mistake. Shown from the first render, it is simply there. With reduced motion it appears and goes at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Pop`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PopProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower bounces more. */
  damping?: number
  /** The size it grows from, where 1 is full size. */
  scale?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `Pop`: `stiffness = 439`, `damping = 29.3`, `scale = 0.5`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.1. Default 29.3.
- `scale` (Grows from): a number from 0 to 0.95 in steps of 0.05. Default 0.5.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Pop**: a spring with stiffness 439 and damping 29.3. Starts from: scale $scale, opacity 0. Why: Apple's bouncy spring (bounce 0.3) at 0.3 seconds, as stiffness and damping; growing from half size is common practice for a badge, which is small enough to start that far back.
- **Leave**: a spring with stiffness 878 and damping 59.3. Why: Twice the stiffness, critically damped: exits are quicker than entrances and do not bounce, as in Material's paired transitions.

The same timing, written as CSS, for reference:

```css
/* The spring baked into linear(). Show and hide with the hidden attribute. */
.badge {
  transition:
    scale 492ms linear(0, 0.07, 0.227, 0.414, 0.594, 0.746, 0.864, 0.948, 1.002, 1.032, 1.044, 1.046, 1.041, 1.033, 1.024, 1.016, 1.01, 1.005, 1.001, 0.999, 0.998, 0.998, 0.998, 0.998, 0.999, 1),
    opacity 100ms linear,
    display 492ms allow-discrete;
}
.badge[hidden] {
  display: none;
  opacity: 0;
  scale: 0.5;
  transition: scale 120ms ease-in, opacity 120ms ease-in, display 120ms allow-discrete;
}
@starting-style {
  .badge { opacity: 0; scale: 0.5; }
}
@media (prefers-reduced-motion: reduce) {
  .badge, .badge[hidden] { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The badge appears and goes at once, at full size.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Pop {...feel} show={listed} className="absolute -top-2 -right-2">
```

## Keyboard and screen readers

It wraps whatever you give it and adds no role. In the demo the count is part of the button's name and a status line says the patient is on the list, so nothing depends on seeing the badge. Focus stays on the button pressed.

## Done when

- The file exports `Pop` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
