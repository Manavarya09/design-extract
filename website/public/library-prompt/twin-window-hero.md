Build a React animated effect called `TwinWindowHero`: "Twin window hero".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A pinned hero: two out-of-step windows onto one scene slide level, join and open to the full screen while a huge word rises behind the skyline.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A pinned hero. One scene is seen through two tall windows that sit out of step; as the page scrolls they slide level, close the gap between them and open out to the full screen, and one very large word rises from behind the skyline. The scene is drawn in code from the theme, or you pass your own.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TwinWindowHeroProps = {
  /** The very large word that rises behind the skyline. */
  word?: string
  /** How long the hero stays pinned, in screens of scrolling. */
  length?: number
  /** Width of the two windows together at the start, as a percentage of the stage. */
  windowWidth?: number
  /** Height of the windows at the start, as a percentage of the stage. */
  windowHeight?: number
  /** How far the two windows start out of step, as a percentage of the stage height. */
  offset?: number
  /** The gap between the windows at the start, as a percentage of the stage width. */
  gap?: number
  /** How far the scene is zoomed in at the start. 1 is no zoom. */
  zoom?: number
  /** The colour of the sky. */
  accent?: string
  /** The colour of the low sun and the lit windows. */
  glow?: string
  /** The colour of the word. It sits on the sky colour. */
  wordColor?: string
  /** Your own scene behind the word, in place of the drawn sky. */
  scene?: React.ReactNode
  /** Your own cut-out in front of the word, in place of the drawn skyline. */
  foreground?: React.ReactNode
  /** Shown around the windows at the start; fades as they join. */
  intro?: React.ReactNode
  className?: string
  /** Shown over the foot of the scene once it has opened: heading, line, button. */
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `word` (Word): text. Default "Harbor".
- `offset` (Windows out of step, %): a number from 0 to 14 in steps of 1. Default 7.
- `gap` (Gap between windows, %): a number from 0 to 6 in steps of 0.2. Default 1.2.
- `windowWidth` (Starting width, %): a number from 30 to 80 in steps of 2. Default 50.
- `windowHeight` (Starting height, %): a number from 40 to 84 in steps of 2. Default 64.
- `zoom` (Starting zoom): a number from 1 to 1.4 in steps of 0.02. Default 1.14.
- `glow` (Sun and lit windows): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The large word and the drawn scene are decoration and hidden from screen readers; the heading, text and button you pass are ordinary content, and the copy shows itself if a control inside it takes focus. With reduced motion nothing pins or moves: the scene is shown fully open with the word and the copy in place.

## Done when

- The file exports `TwinWindowHero` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
