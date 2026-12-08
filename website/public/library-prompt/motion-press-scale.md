Build a React interface motion called `PressScale`: "Press scale".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-press-scale.json
```

It writes `components/motion/press-scale.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A button shrinks to 97% of its size while it is held and springs back when it is let go. A quick tap turns round from wherever the button has got to.

## How it works

Two springs share one value: a fast one with no overshoot takes it down, so the press answers at once, and a livelier one brings it back. Let go before it is fully down (a quick tap) and the release sets off from where the button is, at the speed it has. Space and Enter press it as a pointer does. With reduced motion the size never changes: the button dims while it is held, at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `PressScale`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`, `primary-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PressScaleProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** The size while held, where 1 is full size. */
  scale?: number
  /** The stiffness of the spring that brings it back. */
  stiffness?: number
  /** The damping of the spring that brings it back. Lower overshoots more. */
  damping?: number
  /** Show it held, whatever the pointer is doing. */
  pressed?: boolean
}
```

Defaults, when a prop is left out:

- `PressScale`: `scale = 0.97`, `stiffness = 439`, `damping = 29.3`

## Settings

Each of these is a prop, with this range and default:

- `scale` (Size while held): a number from 0.85 to 1 in steps of 0.01. Default 0.97.
- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 29.3.

## The feel, in numbers

It is set off by holding it down. Hold to these values; they are the point of the piece.

- **Press**: a spring with stiffness 1400 and damping 67.3. Why: Material 3's fast spatial spring (1400, ratio 0.9): down in about 120ms, inside the 100 to 150ms common practice gives press feedback. 0.97 is common practice too: felt, but the label does not shift.
- **Release**: a spring with stiffness 439 and damping 29.3. Why: Apple's bouncy spring (bounce 0.3) at 0.3 seconds, as stiffness and damping. The way back may take longer than the way down: nobody is waiting on it.

The same timing, written as CSS, for reference:

```css
/* The way back is a spring baked into linear(): fixed length, and it
   forgets its speed on a quick tap. Use the component for the real thing. */
.button {
  transition: scale 492ms linear(0, 0.07, 0.227, 0.414, 0.594, 0.746, 0.864, 0.948, 1.002, 1.032, 1.044, 1.046, 1.041, 1.033, 1.024, 1.016, 1.01, 1.005, 1.001, 0.999, 0.998, 0.998, 0.998, 0.998, 0.999, 1);
}
.button:active {
  scale: 0.97;
  transition: scale 120ms cubic-bezier(0, 0, 0, 1);
}
@media (prefers-reduced-motion: reduce) {
  .button, .button:active { scale: 1; transition: none; }
  .button:active { opacity: 0.75; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The button keeps its size. It dims while it is held, at once, and clears at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PressScale {...feel} data-motion-trigger="" data-motion-track="" pressed={…} className="w-28" onClick={…}>
<PressScale {...feel} className={QUIET}>
```

## Keyboard and screen readers

A native button. Space and Enter press it the way a pointer does and it keeps its focus ring while it moves. Nothing is announced: the press is feedback, not news.

## Done when

- The file exports `PressScale` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
