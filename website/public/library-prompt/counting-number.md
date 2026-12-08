Build a React animated effect called `CountingNumber`: "Counting number".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/counting-number.json
```

It writes `components/effects/counting-number.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A figure that runs up or down to its value when it comes on screen and slows into the final number, with steady digit widths.

## How it works

Digits keep equal widths and the room for the finished figure is held from the start, so nothing beside it shifts.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `CountingNumber`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CountingNumberProps = {
  /** The figure it ends on. */
  value?: number
  /** The figure it starts from. Higher than `value` counts down. */
  from?: number
  /** Seconds the count takes. */
  duration?: number
  /** Digits after the decimal point. */
  decimals?: number
  /** Text before the figure, such as a currency sign. */
  prefix?: string
  /** Text after the figure, such as a percent sign. */
  suffix?: string
  /** How it slows into the final figure. */
  easing?: "settle" | "glide" | "overshoot" | "steady"
  /** Seconds the final figure stays before the count runs again. 0 runs it once. */
  repeat?: number
  /** Group thousands with the locale's separator. */
  separator?: boolean
  /** The locale the figure is written in. Fixed, so server and browser agree. */
  locale?: string
  /** The element to render. */
  as?: React.ElementType
  className?: string
}
```

What the named options look like:

- `"settle"`: Most of the way quickly, then a long slow finish.
- `"glide"`: A gentler slowing, spread over the whole run.
- `"overshoot"`: Runs a little past the value and comes back to it.
- `"steady"`: The same pace throughout.

Defaults, when a prop is left out:

- `CountingNumber`: `value = 1204`, `from = 0`, `duration = 1.8`, `decimals = 0`, `prefix = ""`, `suffix = ""`, `easing = "settle"`, `repeat = 0`, `separator = true`, `locale = "en-US"`

## Settings

Each of these is a prop, with this range and default:

- `value` (Value): a number from 0 to 5000 in steps of 1. Default 1204.
- `from` (Starts from): a number from 0 to 5000 in steps of 50. Default 0.
- `duration` (Duration, seconds): a number from 0.4 to 5 in steps of 0.1. Default 1.8.
- `easing` (Slows down): one of "settle", "glide", "overshoot", "steady". Default "settle".
- `decimals` (Decimal places): a number from 0 to 2 in steps of 1. Default 0.
- `suffix` (After the figure): text. Default "".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CountingNumber {...props} repeat={1.4} />
<CountingNumber {...props} />
<CountingNumber {...pace} value={38} suffix="%" />
```

## Keyboard and screen readers

Screen readers get the final figure only, with its prefix and suffix; the running digits are hidden from them. Nothing here takes focus. With reduced motion the final figure is shown at once.

## Done when

- The file exports `CountingNumber` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
