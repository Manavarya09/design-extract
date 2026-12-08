Build a React interface motion called `SpringInCss`: "Spring in CSS".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-spring-in-css.json
```

It writes `components/motion/spring-in-css.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A spring baked into a CSS linear() easing with a duration to match, so a stylesheet can run it. Set beside the real spring, which keeps its speed when interrupted.

## How it works

A spring with no script running it. The kit works out where a spring of this stiffness and damping is at each moment, writes those positions into a CSS linear() easing, and pairs it with the time the spring takes to settle. The move itself is then one CSS transition on translate, which the browser can run off the main thread. What is lost is the spring's memory: a new `at` mid-flight sets off from where the children are, but from a standstill, because a transition does not know how fast it was going. Use it where nothing can interrupt, and the kit's spring where a person can. With reduced motion the children are at the new place at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SpringInCss`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SpringInCssProps = {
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

- `SpringInCss`: `at = 0`, `distance = 120`, `axis = "x"`, `stiffness = 439`, `damping = 35.6`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.1. Default 35.6.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Move**: a spring with stiffness 439 and damping 35.6. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, sampled into a CSS linear() easing; its duration is the time the spring takes to settle within a thousandth of its end.

The same timing, written as CSS, for reference:

```css
.moves {
  translate: calc(12rem * var(--at, 0)) 0;
  /* Browsers without linear() get a plain ease-out of the same length. */
  transition: translate 425ms cubic-bezier(0, 0, 0, 1);
}
@supports (transition-timing-function: linear(0, 1)) {
  .moves {
    transition-timing-function: linear(0, 0.071, 0.222, 0.394, 0.555, 0.689, 0.793, 0.87, 0.924, 0.96, 0.982, 0.995, 1.002, 1.006, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1.001, 1);
  }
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

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing travels: both markers are at their new places at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SpringInCss {...feel} at={…} distance={TRAVEL} className={…} />
```

## Keyboard and screen readers

The motion is decoration and hidden from screen readers. The button is a real button, says whether it is pressed, and keeps focus while the markers move.

## Done when

- The file exports `SpringInCss` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
