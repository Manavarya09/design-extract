Build a React interface motion called `Spring`: "Snappy spring".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-spring.json
```

It writes `components/motion/spring.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The default for pressed, toggled and moved things: a real spring that can be sent somewhere new mid-flight and keeps its speed. Shown on a marker and on a visit changing its hour.

## How it works

A wrapper for things a person presses, toggles or moves. Its children sit `at` steps of `distance` from where the layout put them and travel to a new `at` on a real spring from the kit, not a baked curve: change `at` while they are still travelling and they turn toward the new place from where they are, at the speed they have, with no restart. The spring has no duration; stiffness and damping decide how soon it arrives and whether it overshoots. Only translate is written, frame by frame. With reduced motion the children are at the new place at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Spring`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SpringProps = {
  /** Where the children are, in steps of `distance`. 0 is where the layout put them. */
  at?: number
  /** One step: pixels, or any CSS length. */
  distance?: number | string
  /** The direction of travel. */
  axis?: "x" | "y"
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  children?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `Spring`: `at = 0`, `distance = 120`, `axis = "x"`, `stiffness = 439`, `damping = 35.6`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.1. Default 35.6.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Move**: a spring with stiffness 439 and damping 35.6. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, as stiffness and damping.

The same timing, written as CSS, for reference:

```css
/* The spring baked into linear(). It has a fixed length and forgets its
   speed when it is interrupted; use the component where a person can
   change their mind mid-flight. */
.moves {
  translate: 0 calc(3rem * var(--at, 0));
  transition: translate 425ms linear(0, 0.071, 0.222, 0.394, 0.555, 0.689, 0.793, 0.87, 0.924, 0.96, 0.982, 0.995, 1.002, 1.006, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1.001, 1);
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

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing travels: the visit and the marker are at their new places at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Spring {...feel} at={…} distance={…} className="absolute top-[5px] left-[5px] size-7 rounded-full bg-primary" />
<Spring {...feel} at={…} axis="y" distance={48} className="absolute top-1 right-2 left-16 flex h-10 items-center rounded-button bg-primary px-3 text-sm font-medium text-primary-foreground">
```

## Keyboard and screen readers

The motion is decoration. The button is a real button and keeps focus while the visit moves, and a polite status line says which hour the visit is at now.

## Done when

- The file exports `Spring` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
