Build a React animated effect called `SignatureLoader`: "Signature loader".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A loading screen that signs its name: one pen stroke draws the mark with a lit tip, the name is typed under it and a hairline fills.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A loading screen that signs its name. One pen stroke draws the mark with a lit tip running ahead of it, the name is typed underneath, a rule opens from the middle and a hairline fills as the work gets done. When the mark is finished the light keeps travelling round it.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SignatureLoaderProps = {
  /** The name typed under the mark. */
  label?: string
  /** The mark, as SVG path data with absolute M commands. Each pen-down is drawn in turn. */
  path?: string
  /** The box the path was drawn in. */
  viewBox?: string
  /** Seconds the pen takes to draw the mark. */
  duration?: number
  /** Stroke width, in the path's own units. */
  thickness?: number
  /** Start again after a pause, for as long as it is on screen. */
  loop?: boolean
  /** Show the rule and the hairline under the name. */
  showProgress?: boolean
  /** 0 to 100. Leave it out and the hairline fills by itself. */
  progress?: number
  /** Colour of the stroke. Any CSS colour. */
  color?: string
  /** Colour of the lit tip and the caret. */
  accent?: string
  /** Colour the hairline starts in as it fills. */
  glow?: string
  /** Shows a quiet button under the bar and is called when it is pressed. */
  onSkip?: () => void
  /** The words on that button. */
  skipLabel?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `label` (Name): text. Default "Harbor".
- `duration` (Drawing time, seconds): a number from 0.8 to 5 in steps of 0.1. Default 2.2.
- `thickness` (Stroke width): a number from 1 to 7 in steps of 0.5. Default 3.
- `loop` (Repeat): true or false. Default true.
- `showProgress` (Progress bar): true or false. Default true.
- `color` (Stroke colour): a CSS colour, by default a theme variable. Default "var(--foreground)".
- `accent` (Tip colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

It is a status region that reads as the name and the word loading; the drawing and the typed letters are hidden from screen readers. The optional skip control is a real button. With reduced motion the finished mark, name and bar are shown and nothing moves.

## Done when

- The file exports `SignatureLoader` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
