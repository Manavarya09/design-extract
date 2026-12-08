Build a React interface motion called `IndeterminateBar`: "Indeterminate bar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-indeterminate-bar.json
```

It writes `components/motion/indeterminate-bar.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A bar for a wait of unknown length: two segments cross the track in a 1.8 second loop, a long one easing in and out and a short one that follows and slows, so something is always on its way.

## How it works

A bar for a wait whose length nobody knows. Two segments cross the track in a loop: a long one that eases in and out, and a short one that sets off as the first is leaving and slows as it goes, so there is always something on its way and the loop has no obvious seam. Each segment is as wide as the track and is moved and sized with translate and scale only. The keyframes are the library's own. When `active` goes false the bar fades and the loop stops once it is out of sight. With reduced motion nothing travels: the whole track is filled and breathes in opacity.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `IndeterminateBar`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type IndeterminateBarProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** What is being waited for, for screen readers. */
  label: string
  /** False once the wait is over: the bar fades out. */
  active?: boolean
  /** Milliseconds one loop takes. */
  duration?: number
  /** The bar's height in pixels. */
  thickness?: number
}
```

Defaults, when a prop is left out:

- `IndeterminateBar`: `active = true`, `duration = 1800`, `thickness = 4`

## Settings

Each of these is a prop, with this range and default:

- `duration` (One loop, ms): a number from 800 to 4000 in steps of 100. Default 1800.
- `thickness` (Height, px): a number from 2 to 8 in steps of 1. Default 4.

## The feel, in numbers

It is set off by nothing: it runs while it is shown. Hold to these values; they are the point of the piece.

- **Long segment**: 1800ms with `cubic-bezier(0.65, 0, 0.35, 1)`. Starts from: 40% of the track, growing to 60%, crossing in the first 60% of the loop. Why: The idea is Material 3's linear progress indicator: two segments on different curves in a loop of 1.5 to 2 seconds. The keyframes and curves are written for the library.
- **Short segment**: 1800ms with `cubic-bezier(0.2, 0.6, 0.3, 1)`. Starts from: 25% of the track, shrinking to 10%, crossing in the last 55% of the loop. Why: It sets off before the long segment has left and slows as it goes, so the two overlap and the loop has no empty moment.

The same timing, written as CSS, for reference:

```css
.bar { position: relative; height: 4px; overflow: hidden; border-radius: 999px; }
.bar > span { position: absolute; inset: 0; transform-origin: left; border-radius: inherit; background: var(--primary); }
.bar > .long { animation: long 1800ms linear infinite; }
.bar > .short { animation: short 1800ms linear infinite; }
/* translate is the left edge, scale the length, both as parts of the track. */
@keyframes long {
  0% { translate: -40% 0; scale: 0.4 1; animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1); }
  60%, 100% { translate: 100% 0; scale: 0.6 1; }
}
@keyframes short {
  0%, 45% { translate: -25% 0; scale: 0.25 1; animation-timing-function: cubic-bezier(0.2, 0.6, 0.3, 1); }
  100% { translate: 100% 0; scale: 0.1 1; }
}
@keyframes breathe { 50% { opacity: 0.35; } }
@media (prefers-reduced-motion: reduce) {
  .bar > .short { display: none; }
  .bar > .long { translate: none; scale: none; animation: breathe 1600ms ease-in-out infinite; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It plays when it arrives; nothing else on the page moves by itself.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing travels. The whole track is filled and breathes slowly in opacity.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<IndeterminateBar {...feel} active={looking} label="Finding the next free time" className="mt-3" />
```

## Keyboard and screen readers

A progressbar with a name and no value, which is how screen readers are told that work is under way but its length is not known. It is hidden from them once the wait is over. It takes no focus.

## Done when

- The file exports `IndeterminateBar` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
