Build a React interface motion called `ValueFlash`: "Value flash".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-value-flash.json
```

It writes `components/motion/value-flash.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A cell in a table tints the moment its value changes and the tint fades over 800ms, with a small arrow for up or down. The new value itself is shown at once.

## How it works

A value that tints the moment it changes and lets the tint fade, so the eye is drawn to what is new in a table of numbers. The new value is shown at once; only a tint layer behind it and a small arrow beside it (up or down, for numbers) are animated, both in opacity, through the kit so slow motion reaches them. A second change mid-fade starts the tint again from full. Nothing flashes on first paint. The tint and arrow are decoration: say what changed in a status line of your own. With reduced motion the tint appears at once, stays for the same length of time and leaves with a short fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ValueFlash`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ValueFlashProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** The value. A change in it sets off the flash. */
  value: string | number
  /** What to show, when it is not the value as it is. */
  children?: React.ReactNode
  /** Milliseconds the tint takes to fade. */
  duration?: number
  /** The curve of the fade, as CSS. */
  easing?: string
  /** How strong the tint is at the start, from 0 to 1. */
  strength?: number
}
```

Defaults, when a prop is left out:

- `ValueFlash`: `duration = 800`, `easing = "ease-out"`, `strength = 0.3`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Fade, ms): a number from 200 to 3000 in steps of 50. Default 800.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".
- `strength` (Tint strength): a number from 0.1 to 0.6 in steps of 0.05. Default 0.3.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Tint fades**: 800ms with `ease-out`. Starts from: tint at opacity $strength, in 0ms. Why: Common practice on trading screens and dashboards: the tint is there in 0ms and fades over 600 to 1000ms, so it catches the eye and is gone before the next update.

The same timing, written as CSS, for reference:

```css
/* Give the cell a new data-changed value (or re-add the attribute)
   each time its number changes: that restarts the animation. */
td[data-changed] { animation: flash 800ms ease-out; }
@keyframes flash {
  from { background-color: color-mix(in srgb, var(--primary) calc(0.3 * 100%), transparent); }
  to { background-color: transparent; }
}
@media (prefers-reduced-motion: reduce) {
  /* Hold the tint, then drop it: no long fade. */
  td[data-changed] { animation-timing-function: step-end; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The tint and arrow appear at once, stay for the same length of time, then leave with a 150ms fade. There is no long fade.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ValueFlash {...feel} value={…} className={CELL} />
```

## Keyboard and screen readers

The tint and the arrow are decoration and hidden from screen readers; the value is plain text in a real table cell. Say what changed in a status line, as the demo does. Nothing takes or moves focus.

## Done when

- The file exports `ValueFlash` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
