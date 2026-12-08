Build a React interface motion called `MotionRadio`: "Radio".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-radio.json
```

It writes `components/motion/radio.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The chosen radio's dot grows in from half size as its ring fills, and the dot of the one chosen before shrinks away in less time, so the choice is seen to move.

## How it works

It is the browser's own radio input with its look replaced: give a set the same name and the arrow keys, forms and screen readers work as they always do. The motion is CSS only. With reduced motion the dot is there, or gone, at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `MotionRadio`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `primary-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MotionRadioProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** Milliseconds the dot takes to arrive. */
  duration?: number
  /** Milliseconds the previous dot takes to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The size the dot grows from, where 1 is full size. Never 0. */
  scale?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
}
```

Defaults, when a prop is left out:

- `MotionRadio`: `duration = 150`, `exitDuration = 100`, `scale = 0.5`, `easing = "ease-out"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (In, ms): a number from 0 to 600 in steps of 10. Default 150.
- `exitDuration` (Out, ms): a number from 0 to 600 in steps of 10. Default 100.
- `scale` (Grows from): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Dot in**: 150ms with `ease-out`. Starts from: opacity 0, scale $scale. Why: Common practice: 120 to 150ms ease-out from half size. A dot that grows from nothing reads as a blink, and one this small needs no longer.
- **Dot out**: 100ms with `ease-out`. Starts from: opacity 1, scale 1. Why: The old dot leaves in about two thirds of the time, so the eye is on the new one.

The same timing, written as CSS, for reference:

```css
/* <span class="radio"><input type="radio" name="way"><span class="dot"></span></span> */
.radio { position: relative; display: inline-grid; place-items: center; }
.radio > * { grid-area: 1 / 1; }
.radio input {
  appearance: none; width: 20px; height: 20px; border-radius: 50%;
  border: 1px solid var(--input); background: var(--background);
  transition: background-color 100ms ease-out;
}
.radio input:checked { background: var(--primary); transition-duration: 150ms; }
.radio .dot {
  width: 8px; height: 8px; border-radius: 50%; background: var(--primary-foreground);
  pointer-events: none;
  opacity: 0;
  scale: 0.5;
  transition: opacity 100ms ease-out, scale 100ms ease-out;
}
.radio input:checked + .dot { opacity: 1; scale: 1; transition-duration: 150ms; }
@media (prefers-reduced-motion: reduce) {
  .radio input, .radio .dot { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The dot and the fill are there, or gone, at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MotionRadio {...feel} className="mt-0.5" name={…} value={item.id} checked={…} onChange={…} />
```

## Keyboard and screen readers

The browser's own radio input with its look replaced: radios that share a name are one tab stop, the arrow keys move and choose, and each says whether it is chosen. Put the set in a fieldset with a legend. The dot is decoration.

## Done when

- The file exports `MotionRadio` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
