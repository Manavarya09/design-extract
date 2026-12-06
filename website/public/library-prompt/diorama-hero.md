Build a React animated effect called `DioramaHero`: "Diorama hero".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A hero built like a paper theatre: sky, clouds, a town, hills and a phone rising out of swaying leaves, each layer sliding at its own depth as you scroll or point.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A hero built like a paper theatre: a lit sky, drifting clouds, a town on the horizon, two ranges of hills and a phone rising out of swaying leaves at the front. Every layer sits at its own depth, so they slide past each other as the page scrolls and as the pointer moves. All drawn in code.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DioramaHeroProps = {
  /** The words and buttons, set over the sky at the top. */
  children?: React.ReactNode
  /** What stands in the leaves at the front. Left out, a drawn phone; null for nothing. */
  subject?: React.ReactNode
  /** Width of whatever stands in the leaves, in pixels. */
  subjectWidth?: number
  /** How far the layers slide past each other as the page scrolls. 0 turns it off. */
  depth?: number
  /** How far the layers follow the pointer. 0 turns it off. */
  follow?: number
  /** A slow side-to-side drift of the whole scene when left alone. 0 holds it still. */
  sway?: number
  /** How fast the clouds cross. 0 parks them. */
  wind?: number
  /** How many clouds, up to 8. */
  clouds?: number
  /** Draw the town on the horizon. */
  town?: boolean
  /** The colour the sky, hills and leaves are mixed from. Any CSS colour. */
  color?: string
  /** Colour of the low sun, its glow and the lit windows. Any CSS colour. */
  glowColor?: string
  /** Smallest height of the hero in pixels. */
  minHeight?: number
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `depth` (Slide on scroll): a number from 0 to 2.5 in steps of 0.1. Default 1.
- `follow` (Follows the pointer): a number from 0 to 3 in steps of 0.1. Default 1.
- `sway` (Idle drift): a number from 0 to 3 in steps of 0.1. Default 1.
- `wind` (Cloud speed): a number from 0 to 6 in steps of 0.2. Default 1.
- `clouds` (Clouds): a number from 0 to 8 in steps of 1. Default 6.
- `town` (Town on the horizon): true or false. Default true.
- `color` (Scene colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The scene is decoration and is hidden from screen readers; the words and buttons you put in it stay ordinary content and nothing in the scene takes focus. With reduced motion the scene is a still picture: no drift, no sliding with scroll or pointer.

## Done when

- The file exports `DioramaHero` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
