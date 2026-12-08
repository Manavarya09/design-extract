Build a React interface motion called `SnapBack`: "Snap back".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-snap-back.json
```

It writes `components/motion/snap-back.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A visit card follows the pointer, resisting more the further it is pulled, and springs home from the speed it was let go at. It can be caught again mid-flight.

## How it works

Something that can be picked up but has nowhere else to go. It follows the pointer, more and more reluctantly the further it is pulled, and on release springs home from the speed it was let go at: flick it outward and it carries on a little before it turns. The spring is the kit's, held at the pointer while dragging, so the release has no seam, and it can be caught again mid-flight. An arrow key tugs it that way for as long as the key is down. With reduced motion it still follows the pointer, since that is the person's own movement, and is home at once on release.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SnapBack`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SnapBackHandle = { hold(x: number, y: number): void; release(velocityX?: number, velocityY?: number): void }

export type SnapBackProps = {
  /** The spring's stiffness. Higher comes home sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots home more. */
  damping?: number
  /** The furthest it can be pulled from home, in pixels. */
  distance?: number
  /** What it is, for screen readers. */
  label: string
  handle?: React.Ref<SnapBackHandle>
  children: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `SnapBack`: `stiffness = 500`, `damping = 28`, `distance = 140`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 500.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 28.
- `distance` (Furthest pull, px): a number from 40 to 320 in steps of 10. Default 140.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Return**: a spring with stiffness 500 and damping 28. Why: Motion's drag boundary spring, stiffness 500, with its damping raised from 10 to 28: firm enough for interface furniture, one small overshoot. It starts at the release velocity.

The same timing, written as CSS, for reference:

```css
/* CSS cannot follow a pointer or take its speed. Set --x and --y from
   pointermove while dragging; on release set both to 0 and let the
   baked spring run. It starts from rest: use a real spring for flicks. */
.card {
  touch-action: none;
  translate: var(--x, 0px) var(--y, 0px);
  transition: translate 467ms linear(0, 0.085, 0.274, 0.493, 0.696, 0.857, 0.971, 1.04, 1.073, 1.08, 1.072, 1.056, 1.039, 1.023, 1.01, 1.001, 0.996, 0.994, 0.994, 0.994, 0.996, 0.997, 0.998, 1);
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

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It still follows the pointer, which is the person's own movement, and is back in its place at once on release.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SnapBack {...feel} handle={card} label={…} className="-m-px rounded-button">
```

## Keyboard and screen readers

The card is one tab stop, named after the visit, with a description saying it returns when let go. Holding an arrow key tugs it that way and letting go sends it home, so the motion is not for the pointer alone. Focus never moves. Nothing about the visit changes, so nothing is announced.

## Done when

- The file exports `SnapBack` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
