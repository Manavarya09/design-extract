Build a React animated effect called `FieldLines`: "Field lines".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Fine streaks lined up with a field, like iron filings around magnets, as two or three glowing poles orbit slowly and one follows the pointer.

## How it works

Thousands of fine streaks that line up with a field, like iron filings around magnets. Two or three poles orbit slowly and one follows the pointer; each pixel walks a short way along the field in both directions and averages a grain as it goes, which smears the grain into strokes. The strokes run from one colour in the weak field to another near the poles, and each pole has a soft bloom. Falls back to a still CSS gradient without WebGL.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FieldLinesProps = {
  /** How many poles: 2 or 3. */
  poles?: 2 | 3
  /** Length of a streak, in pixels. */
  streak?: number
  /** How fine the streaks are, 0 (broad) to 1 (hair fine). */
  fineness?: number
  /** How fast the poles orbit. 1 is slow; 0 holds them still. */
  speed?: number
  /** Strength of the bloom at each pole, 0 to 1.5. */
  glow?: number
  /** Colour of the streaks in the weak field. Any CSS colour. */
  color?: string
  /** Colour near the poles. */
  poleColor?: string
  /** Whether one pole follows the pointer while it is over the canvas. */
  pointerPole?: boolean
  /** How much the streaks dim behind the centre, where words go, 0 to 1. */
  calm?: number
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `poles` (Poles): one of 2, 3. Default 3.
- `streak` (Streak length, px): a number from 10 to 70 in steps of 2. Default 34.
- `fineness` (Fineness): a number from 0 to 1 in steps of 0.05. Default 0.6.
- `speed` (Orbit speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `glow` (Glow at the poles): a number from 0 to 1.5 in steps of 0.05. Default 1.
- `poleColor` (Colour near the poles): a CSS colour, by default a theme variable. Default "var(--ring)".
- `pointerPole` (Pointer pole): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. Nothing needs the pointer or keyboard. With reduced motion one still picture of the field is drawn and no pole follows the pointer.

## Done when

- The file exports `FieldLines` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
