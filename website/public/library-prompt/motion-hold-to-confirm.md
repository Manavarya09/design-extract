Build a React interface motion called `HoldToConfirm`: "Hold to confirm".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-hold-to-confirm.json
```

It writes `components/motion/hold-to-confirm.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A fill sweeps across a button for as long as it is held, and the action happens only when the fill arrives. Let go early and the fill runs back in a fifth of a second.

## How it works

CSS only: the fill is a second copy of the label in the button's filled colours, cut with clip-path, on a straight-line transition (a hold is a clock, so it is not eased); the action is taken when that transition ends, so nothing is timed in script. A pointer holds it, and so does Space or Enter. A click that comes with no press behind it (a screen reader's) starts the fill by itself and a second one stops it. With reduced motion the fill still sweeps, because it is the only thing that shows how long is left; the way back is instant.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `HoldToConfirm`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HoldToConfirmProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** Called once, when the fill arrives. */
  onConfirm?: () => void
  /** Shown on the full button until it is let go, such as "Cancelled". */
  confirmed?: React.ReactNode
  /** Milliseconds it has to be held. */
  duration?: number
  /** Milliseconds the fill takes to run back after an early release. */
  exitDuration?: number
  /** The curve of the way back, as CSS. */
  easing?: string
  /** Show it held, whatever the pointer is doing. */
  held?: boolean
}
```

Defaults, when a prop is left out:

- `HoldToConfirm`: `duration = 1500`, `exitDuration = 200`, `easing = "ease-out"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Hold, ms): a number from 500 to 3000 in steps of 50. Default 1500.
- `exitDuration` (Way back, ms): a number from 50 to 600 in steps of 10. Default 200.
- `easing` (Way back curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by holding it down. Hold to these values; they are the point of the piece.

- **Fill**: 1500ms with `linear`. Why: Common practice: a straight-line fill over 1 to 2 seconds. It is a clock, so it is not eased, and 1.5 seconds is long enough to be meant and short enough to bear.
- **Way back**: 200ms with `ease-out`. Why: Common practice: back in 200ms on an ease-out, so letting go answers at once.

The same timing, written as CSS, for reference:

```css
/* .fill is a second copy of the label in the filled colours, laid over the
   button. Set data-held while the pointer, Space or Enter is down, and act
   on the fill's transitionend if it is still held. */
.hold { position: relative; touch-action: none; user-select: none; }
.hold .fill {
  position: absolute;
  inset: 0;
  clip-path: inset(0 100% 0 0);
  transition: clip-path 200ms ease-out;
}
.hold[data-held] .fill {
  clip-path: inset(0 0 0 0);
  transition: clip-path 1500ms linear;
}
@media (prefers-reduced-motion: reduce) {
  /* The fill is the progress, so it stays. The way back is instant. */
  .hold:not([data-held]) .fill { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The fill still sweeps, in a straight line, because it is the only thing that shows how long is left to hold. The way back after an early release is instant.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HoldToConfirm {...feel} data-motion-trigger="" className="w-40" held={…} confirmed={…} onConfirm={…} >
```

## Keyboard and screen readers

A native button. Holding Space or Enter fills it as holding the pointer does, and letting go early cancels. It is described by a line saying how long to hold. A screen reader's click, which cannot be held, starts the fill by itself and a second click stops it. Say the result in a status line, as the demo does.

## Done when

- The file exports `HoldToConfirm` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
