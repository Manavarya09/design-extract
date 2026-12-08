Build a React interface motion called `SnapToTarget`: "Snap to target".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-snap-to-target.json
```

It writes `components/motion/snap-to-target.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A thrown visit card lands in the slot its throw was heading for: the end point is projected from the release speed, then a spring carries the card there.

## How it works

A card that lives in one of a few slots and can be thrown at another. It follows the pointer; on release the kit's project() says where a throw at that speed would end, the slot nearest that point is chosen, and a spring carries the card there starting from the speed of the release. So a short flick reaches the next slot and a slow drag has to be carried over. The slots are a radio group: the arrow keys, or a click on a slot, send the card on the same spring. The card rests inside its slot's grid cell and only translate moves it, so nothing is measured while it is still. With reduced motion it follows the pointer and is in the chosen slot at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SnapToTarget`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SnapToTargetProps = {
  /** The slots' names, in reading order. */
  slots: string[]
  /** How many slots sit side by side. */
  columns?: number
  /** The slot the card is in, when you hold the state yourself. */
  value?: number
  /** The slot it starts in, when you do not. */
  defaultValue?: number
  onValueChange?: (index: number) => void
  /** The spring's stiffness. Higher lands sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots the slot more. */
  damping?: number
  /** The share of its speed a throw keeps each millisecond, which decides how far a flick reaches. */
  deceleration?: number
  /** What is being placed, for screen readers: the group is named with it. */
  label: string
  /** The card. */
  children: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `SnapToTarget`: `columns = 2`, `defaultValue = 0`, `stiffness = 439`, `damping = 36`, `deceleration = 0.998`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 36.
- `deceleration` (Throw reach): a number from 0.99 to 0.999 in steps of 0.001. Default 0.998.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Landing**: a spring with stiffness 439 and damping 36. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, started at the release velocity. Choosing the slot from the projected end of the throw, at the iOS scroll deceleration rate of 0.998 a millisecond, is the method in Apple's fluid interfaces guidance.

The same timing, written as CSS, for reference:

```css
/* CSS cannot follow a pointer or read its speed. On release, in script:
     end = now + (velocity / 1000) * 0.998 / (1 - 0.998)
   choose the slot nearest `end`, set --x and --y to it, and let the
   baked spring run. It starts from rest; a real spring keeps the speed. */
.card {
  touch-action: none;
  translate: var(--x, 0px) var(--y, 0px);
  transition: translate 425ms linear(0, 0.071, 0.221, 0.392, 0.551, 0.684, 0.788, 0.865, 0.919, 0.955, 0.978, 0.992, 1, 1.004, 1.005, 1.005, 1.004, 1.004, 1.003, 1.002, 1.001, 1);
}
.card[data-dragging] { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The card follows the pointer, which is the person's own movement, and is in the chosen slot at once on release or from the keyboard.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SnapToTarget {...feel} slots={ROOMS} value={room} onValueChange={setRoom} label={…}>
```

## Keyboard and screen readers

The slots are a radio group named after what is being placed: one tab stop, the arrow keys move the card between slots, Home and End jump to the first and last, and each slot says whether it is chosen. A click on a slot does the same. The dragged card is a picture of that choice and is hidden from screen readers.

## Done when

- The file exports `SnapToTarget` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
