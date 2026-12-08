Build a React interface motion called `BouncySpring`: "Bouncy spring".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-bouncy-spring.json
```

It writes `components/motion/bouncy-spring.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A spring that goes about 5% past its end and settles back, for small playful confirmations only. Shown on a marker and on a badge that pops in when a patient is checked in.

## How it works

A wrapper for a small, playful confirmation: a tick, a badge, a count that just went up. When `show` turns true its children pop in, growing from a part of their size on a spring that goes a little past full size and settles back. It is the kit's real spring, so turning `show` off mid-pop turns the children round from where they are, at the speed they have. Keep it for small things that happen now and then: on a panel or a page the same overshoot looks like a mistake. Only scale and opacity are written, frame by frame. With reduced motion the children are simply there, or not.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `BouncySpring`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BouncySpringProps = {
  /** True: the children are in. False: they are hidden. */
  show: boolean
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** The size the children grow from, where 1 is full size. */
  scale?: number
  children?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `BouncySpring`: `stiffness = 439`, `damping = 29.3`, `scale = 0.5`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.1. Default 29.3.
- `scale` (Grows from): a number from 0 to 1 in steps of 0.05. Default 0.5.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Pop**: a spring with stiffness 439 and damping 29.3. Starts from: opacity 0, scale $scale. Why: Apple's bouncy spring (bounce 0.3) at 0.3 seconds, as stiffness and damping.

The same timing, written as CSS, for reference:

```css
/* The spring baked into linear(), overshoot included. It forgets its
   speed when interrupted, which a badge that pops in once can afford. */
.badge {
  transition:
    scale 492ms linear(0, 0.07, 0.227, 0.414, 0.594, 0.746, 0.864, 0.948, 1.002, 1.032, 1.044, 1.046, 1.041, 1.033, 1.024, 1.016, 1.01, 1.005, 1.001, 0.999, 0.998, 0.998, 0.998, 0.998, 0.999, 1),
    opacity 120ms linear;
}
.badge[data-state="away"] {
  scale: 0.5;
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .badge { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing grows or bounces: the badge is there at once, and the marker is at its new end at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BouncySpring {...feel} show={here} className="shrink-0 items-center gap-1 rounded-full bg-primary py-0.5 pr-2 pl-1.5 text-xs font-medium text-primary-foreground">
```

## Keyboard and screen readers

The bounce is decoration. The button is a real button and keeps focus; the badge is hidden from screen readers until it is in, and a polite status line says the patient is checked in.

## Done when

- The file exports `BouncySpring` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
