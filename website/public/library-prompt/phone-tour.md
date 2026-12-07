Build a React animated effect called `PhoneTour`: "Phone tour".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A walk-through beside a phone: each step plays in turn on a shape that changes outline, colour and lean, with a timed bar, a spring as the phone settles and dots to jump.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A product walk-through: a short list of steps beside a phone. The phone plays each step in turn on a soft shape that changes outline, colour and lean as it goes; the screen blurs across to the next one, the phone settles with a small spring, and a bar under the current step shows how long is left.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PhoneTourStep = {
  /** The sentence for this step. */
  text: string
  /** What the phone shows during this step. Drawn at the phone's width. */
  screen: React.ReactNode
  /** Which way the shape behind the phone leans, in degrees. */
  tilt?: number
}

export type PhoneTourProps = {
  /** The steps, in order: a sentence and what the phone shows for it. */
  steps?: PhoneTourStep[]
  /** Seconds each step stays up before the next one plays. */
  stepSeconds?: number
  /** Move through the steps by itself. Off, it waits to be clicked. */
  autoplay?: boolean
  /** Which side the phone stands on when there is room for two columns. */
  side?: "right" | "left"
  /** Width of the phone in pixels. */
  phoneWidth?: number
  /** How strongly the shape behind the phone leans. 0 keeps it level. */
  lean?: number
  /** Colour of the shape on the odd steps. Any CSS colour. */
  shapeColor?: string
  /** Colour of the shape on the even steps. Any CSS colour. */
  secondColor?: string
  /** Show the list of steps. Off, the phone stands alone with its dots. */
  showSteps?: boolean
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `stepSeconds` (Time on each step, seconds): a number from 1.5 to 10 in steps of 0.5. Default 4.
- `autoplay` (Plays by itself): true or false. Default true.
- `side` (Phone stands): one of "right", "left". Default "right".
- `phoneWidth` (Phone width, px): a number from 200 to 280 in steps of 4. Default 240.
- `lean` (Lean of the shape): a number from 0 to 3 in steps of 0.1. Default 1.
- `shapeColor` (Shape colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Shape colour, every other step): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Every step is a button that shows its screen, and says which is current; a pause button stops the tour, and the dots do the same as the steps. The phone's screens are illustration and are hidden from screen readers. With reduced motion the tour does not advance by itself and screens change at once.

## Done when

- The file exports `PhoneTour` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
