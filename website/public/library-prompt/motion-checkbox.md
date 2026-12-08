Build a React interface motion called `MotionCheckbox`: "Checkbox".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-checkbox.json
```

It writes `components/motion/checkbox.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The box fills in 100ms and the tick draws itself in 150ms, starting 50ms later. Unchecking pulls the tick back and clears the fill together, in about half the time.

## How it works

A checkbox that fills first and then draws its tick: the box takes its colour in 100ms and the tick is drawn from its short stroke to its long one, starting a moment later, so the two read as one quick gesture. Unchecking is quicker: the tick is pulled back and the fill goes together. It is the browser's own checkbox with its look replaced, so the keyboard, forms and screen readers get the real thing, and the motion is CSS only. With reduced motion the box and the tick change at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `MotionCheckbox`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `primary-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MotionCheckboxProps = Omit<React.ComponentProps<"input">, "type"> & {
  /** Milliseconds the box takes to fill. */
  duration?: number
  /** Milliseconds the tick takes to draw. */
  tickDuration?: number
  /** Milliseconds the tick waits after the fill starts. */
  delay?: number
  /** Milliseconds to uncheck. Keep it under the others. */
  exitDuration?: number
  /** The tick's curve, as CSS. An ease-out: it should start fast. */
  easing?: string
}
```

Defaults, when a prop is left out:

- `MotionCheckbox`: `duration = 100`, `tickDuration = 150`, `delay = 50`, `exitDuration = 80`, `easing = "ease-out"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Fill, ms): a number from 0 to 500 in steps of 10. Default 100.
- `tickDuration` (Tick, ms): a number from 50 to 800 in steps of 10. Default 150.
- `delay` (Tick waits, ms): a number from 0 to 400 in steps of 10. Default 50.
- `exitDuration` (Uncheck, ms): a number from 0 to 500 in steps of 10. Default 80.
- `easing` (Tick curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Fill**: 100ms with `ease-out`. Why: Common practice: 100ms, the shortest change still seen as a change, so the box answers on the press and the tick has something to land on.
- **Tick**: 150ms with `ease-out`. Why: Common practice: a 150ms ease-out stroke that starts 50ms after the fill, so the whole check is over in 200ms, Material's short range.
- **Uncheck**: 80ms with `ease-out`. Why: Leaving is quicker than arriving: about half the tick's time, with no wait.

The same timing, written as CSS, for reference:

```css
input[type="checkbox"] {
  appearance: none; width: 20px; height: 20px; border-radius: 6px;
  border: 1px solid var(--input); background: var(--background);
  transition: background-color 80ms ease-out;
}
input[type="checkbox"]:checked {
  background: var(--primary);
  transition-duration: 100ms;
}
/* <svg viewBox="0 0 20 20"><path d="M5.5 10.4l3 3.1 6-7" pathLength="1" /></svg> after the input */
input[type="checkbox"] + svg path {
  fill: none; stroke: var(--primary-foreground); stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
  stroke-dasharray: 1 1.1; stroke-dashoffset: 1.02;
  transition: stroke-dashoffset 80ms ease-out;
}
input[type="checkbox"]:checked + svg path {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 150ms ease-out 50ms;
}
@media (prefers-reduced-motion: reduce) {
  input[type="checkbox"], input[type="checkbox"] + svg path { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The box fills and the tick is there at once; nothing is drawn.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MotionCheckbox {...feel} className="mt-0.5" checked={…} onChange={…} />
```

## Keyboard and screen readers

The browser's own checkbox with its look replaced: Space toggles it, it says whether it is checked, it works in a form and with a label around it or pointing at it. The tick is decoration and hidden from screen readers.

## Done when

- The file exports `MotionCheckbox` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
