Build a React animated effect called `WorkedAnswerBoard`: "Worked answer board".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A piece of working written out step by step: a line, a drawn brace with its label, a wrong figure struck through and the right one boxed and lit, led by a glowing nib.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A short piece of working written out one step at a time, the way a tutor builds it on a board: a line is written, a brace is drawn under it and labelled, the wrong figure is boxed and struck through, the right one is boxed and lit, and a note finishes it. A glowing nib leads each stroke. Then it holds, clears and starts again.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BoardStep = {
  /** line: a main line. note: a small aside. brace: a brace under the step before, with this text beneath it. struck: boxed, then crossed out. boxed: boxed and lit. */
  kind: "line" | "note" | "brace" | "struck" | "boxed"
  text: string
}

export type WorkedAnswerBoardProps = {
  /** The working, in the order it is written. */
  steps?: BoardStep[]
  /** How fast it is written. 1 is an unhurried hand. */
  speed?: number
  /** Seconds the finished board stays before it clears. */
  hold?: number
  /** Clear and write it again, for as long as it is on screen. */
  loop?: boolean
  /** Show the glowing nib that leads each stroke. */
  nib?: boolean
  /** Size of the writing: 1 suits a section, 2 a hero. */
  size?: number
  /** Colour of the brace and the crossing-out. Any CSS colour. */
  color?: string
  /** Colour of the lit box and the nib. */
  accentColor?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `speed` (Writing speed): a number from 0.4 to 3 in steps of 0.1. Default 1.
- `size` (Size): a number from 0.6 to 1.6 in steps of 0.05. Default 1.
- `hold` (Hold when finished, seconds): a number from 0.5 to 6 in steps of 0.1. Default 2.4.
- `loop` (Repeat): true or false. Default true.
- `nib` (Glowing nib): true or false. Default true.
- `color` (Brace and crossing-out): a CSS colour, by default a theme variable. Default "var(--primary)".
- `accentColor` (Lit box and nib): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Every step is ordinary text in reading order, and the struck figure is marked up as deleted text, so a screen reader gets the whole working at once. Nothing needs the pointer or keyboard. With reduced motion the finished board is shown and nothing is written or cleared.

## Done when

- The file exports `WorkedAnswerBoard` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
