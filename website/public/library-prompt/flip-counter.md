Build a React animated effect called `FlipCounter`: "Flip counter".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A number on cards that flip like a mechanical counter: only the digits that change fold over, right to left. Shows a value, a countdown or the time.

## How it works

A number on cards that flip like a mechanical counter. When a digit changes, the top half of the old one folds down over the new one. Only the digits that changed flip, and the flips run from right to left. It shows a value you set, a countdown, or the time of day.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FlipCounterProps = {
  /** What it shows: a number you set, seconds counting down, or the time. */
  mode?: "value" | "countdown" | "clock"
  /** The number shown in value mode. Whole and not negative. */
  value?: number
  /** Where the countdown starts, in seconds. */
  seconds?: number
  /** Height of a digit, in pixels. It shrinks to fit a narrow container. */
  size?: number
  /** Seconds one flip takes. */
  duration?: number
  /** The fewest digits shown in value mode; shorter numbers get leading zeros. */
  minDigits?: number
  /** Commas between thousands in value mode, colons between the parts of a time. */
  separators?: boolean
  /** The words under hours, minutes and seconds. */
  labels?: boolean
  /** Swap card and digit colours: text-coloured cards with page-coloured digits. */
  inverted?: boolean
  /** In value mode, count up unaided, a little at a time. */
  autoplay?: boolean
  /** Colour of the outline a card shows for a moment as its new digit lands. Any CSS colour. */
  glow?: string
  /** Read new values out to screen readers in value mode. */
  announce?: boolean
  /** What the counter is, for screen readers. */
  label?: string
  /** Called once when the countdown reaches zero. */
  onDone?: () => void
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `mode` (Shows): one of "value", "countdown", "clock". Default "value".
- `size` (Digit size, px): a number from 28 to 120 in steps of 2. Default 72.
- `duration` (Flip, seconds): a number from 0.2 to 1.2 in steps of 0.05. Default 0.6.
- `minDigits` (Fewest digits): a number from 1 to 7 in steps of 1. Default 4.
- `separators` (Separators): true or false. Default true.
- `inverted` (Inverted colours): true or false. Default false.
- `glow` (Landing light): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Screen readers get the value as plain text and the cards are hidden from them. The countdown and clock are a timer that is not read out every second; the value can be asked for at any time. With reduced motion the digits change without flipping.

## Done when

- The file exports `FlipCounter` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
