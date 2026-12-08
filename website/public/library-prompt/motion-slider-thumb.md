Build a React interface motion called `MotionSlider`: "Slider thumb".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-slider-thumb.json
```

It writes `components/motion/slider-thumb.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A slider's thumb grows on a spring when grabbed and a bubble with the value fades in and rises 4px. The value is never eased: it is under the pointer on the same frame.

## How it works

A slider whose thumb grows on a spring when it is grabbed and shows its value in a bubble that fades in and rises a few pixels. The value itself is never eased: the thumb, the fill and the number are where the pointer is on the same frame, because anything a hand is moving must not lag behind it. Underneath is the browser's own range input, unseen but doing the work, so the arrow keys, Home, End and screen readers behave as they always do. The thumb and fill are placed with translate and scale only. With reduced motion the thumb is its grabbed size at once and the bubble does not rise.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `MotionSlider`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MotionSliderProps = Omit<React.ComponentProps<"input">, "type" | "value" | "defaultValue" | "min" | "max" | "step"> & {
  /** The value, when you hold the state yourself. */
  value?: number
  /** The value at the start, when you do not. */
  defaultValue?: number
  onValueChange?: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** What the bubble and screen readers say for a value. */
  format?: (value: number) => string
  /** The thumb spring's stiffness. */
  stiffness?: number
  /** The thumb spring's damping. */
  damping?: number
  /** The thumb's size while it is held, where 1 is its resting size. */
  scale?: number
  /** Milliseconds the bubble takes to appear and to go. */
  duration?: number
  /** Pixels the bubble rises as it appears. */
  distance?: number
  /** Shows the grabbed look without a pointer, for demonstrations. */
  pressed?: boolean
}
```

Defaults, when a prop is left out:

- `MotionSlider`: `min = 0`, `max = 100`, `step = 1`, `format = String`, `stiffness = 1400`, `damping = 67.3`, `scale = 1.2`, `duration = 100`, `distance = 4`, `pressed = false`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 2000 in steps of 1. Default 1400.
- `damping` (Damping): a number from 4 to 100 in steps of 0.1. Default 67.3.
- `scale` (Grows to): a number from 1 to 1.6 in steps of 0.05. Default 1.2.
- `duration` (Bubble, ms): a number from 0 to 500 in steps of 10. Default 100.
- `distance` (Bubble rises, px): a number from 0 to 16 in steps of 1. Default 4.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Thumb grows**: a spring with stiffness 1400 and damping 67.3. Why: Common practice is a thumb at 1.2 on a spring; the spring here is Material 3's fast spatial one (1400, ratio 0.9), the one for small components, so the thumb answers the grab at once.
- **Bubble**: 100ms with `ease-out`. Starts from: opacity 0, $distance px lower. Why: Common practice: a 100ms fade with a 4px rise. Anything slower and the number is still arriving while the hand is already moving.

The same timing, written as CSS, for reference:

```css
/* The spring baked into linear(). No transition on the value: it follows the pointer. */
input[type="range"]::-webkit-slider-thumb { transition: scale 225ms linear(0, 0.162, 0.433, 0.662, 0.818, 0.911, 0.961, 0.986, 0.997, 1.001, 1.002, 1.001, 1); }
input[type="range"]::-moz-range-thumb { transition: scale 225ms linear(0, 0.162, 0.433, 0.662, 0.818, 0.911, 0.961, 0.986, 0.997, 1.001, 1.002, 1.001, 1); }
input[type="range"]:active::-webkit-slider-thumb { scale: 1.2; }
input[type="range"]:active::-moz-range-thumb { scale: 1.2; }
/* <output class="bubble"> after the input, placed over the thumb from the value */
.bubble {
  opacity: 0;
  translate: 0 4px;
  transition: opacity 100ms ease-out, translate 100ms ease-out;
}
input[type="range"]:active + .bubble,
input[type="range"]:focus-visible + .bubble { opacity: 1; translate: 0 0; }
@media (prefers-reduced-motion: reduce) {
  input[type="range"]::-webkit-slider-thumb, input[type="range"]::-moz-range-thumb { transition: none; }
  .bubble { translate: 0 0; transition: opacity 100ms ease-out; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The thumb is its grabbed size at once and the bubble fades in without rising. The value follows the pointer as before, since that is not an animation.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MotionSlider {...feel} id={…} min={1} max={48} value={lead} onValueChange={setLead} format={hours} pressed={held} />
```

## Keyboard and screen readers

The browser's own range input does the work: arrow keys step, Home and End jump to the ends, and screen readers hear the value in words. With keyboard focus the thumb gets a ring and the bubble stays up. The drawn thumb, fill and bubble are decoration.

## Done when

- The file exports `MotionSlider` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
