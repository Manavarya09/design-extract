Build a React interface motion called `HoverLift`: "Hover lift".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-hover-lift.json
```

It writes `components/motion/hover-lift.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card rises 3px under the pointer and a deeper shadow fades in beneath it. Pointer devices only; the shadow is a second layer, so no box-shadow is animated.

## How it works

A card that rises a few pixels under the pointer. CSS only. The button is the part that listens and it never moves, so the card cannot slide out from under a pointer resting on its bottom edge and flicker; the face inside it is what rises. The deeper shadow is a second layer that is always drawn and only fades in, so no box-shadow is animated. It answers hover on devices that have a pointer that hovers, and keyboard focus everywhere. With reduced motion the card stays where it is and the edge and shadow appear at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `HoverLift`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `card`, `card-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HoverLiftProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** Pixels the card rises. */
  distance?: number
  /** Milliseconds to rise. */
  duration?: number
  /** Milliseconds to settle back. Keep it under the rise. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Show it lifted, whatever the pointer is doing. */
  hovered?: boolean
}
```

Defaults, when a prop is left out:

- `HoverLift`: `distance = 3`, `duration = 180`, `exitDuration = 130`, `easing = "ease-out"`

## Settings

Each of these is a prop, with this range and default:

- `distance` (Rise, px): a number from 1 to 12 in steps of 1. Default 3.
- `duration` (Rise, ms): a number from 60 to 600 in steps of 10. Default 180.
- `exitDuration` (Settle, ms): a number from 40 to 600 in steps of 10. Default 130.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by pointing at it, and equally by keyboard focus. Hold to these values; they are the point of the piece.

- **Rise**: 180ms with `ease-out`. Why: Common practice: 2 to 4px in 150 to 200ms on an ease-out, small and quick because a pointer crosses cards all day.
- **Settle**: 130ms with `ease-out`. Why: Back in about three quarters of the rise, as Material's exits are.

The same timing, written as CSS, for reference:

```css
/* .lift listens and stays put; .card inside it moves. */
.card {
  position: relative;
  transition: translate 130ms ease-out;
}
.card::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow: 0 10px 15px -3px rgb(0 0 0 / 0.1), 0 4px 6px -4px rgb(0 0 0 / 0.1);
  opacity: 0;
  pointer-events: none;
  transition: opacity 130ms ease-out;
}
@media (hover: hover) {
  .lift:hover .card { translate: 0 -3px; transition-duration: 180ms; }
  .lift:hover .card::after { opacity: 1; transition-duration: 180ms; }
}
.lift:focus-visible .card { translate: 0 -3px; transition-duration: 180ms; }
.lift:focus-visible .card::after { opacity: 1; transition-duration: 180ms; }
@media (prefers-reduced-motion: reduce) {
  .card, .card::after { transition: none; }
  .lift:hover .card, .lift:focus-visible .card { translate: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The card stays where it is. Its brighter edge and shadow appear at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HoverLift {...feel} {...(i === 0 ? { "data-motion-trigger": "", hovered: shown } : null)} onClick={…}>
```

## Keyboard and screen readers

The card is a native button. Keyboard focus lifts it the way the pointer does and adds a focus ring. Touch screens, which cannot hover, get no lift. The shadow layer is hidden from screen readers.

## Done when

- The file exports `HoverLift` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
