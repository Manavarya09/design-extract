Build a React animated effect called `OrbitPicker`: "Orbit picker".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Things laid out as glowing planets on turning rings round a hub. Pick one and rings spread from it and a note opens beside it; chips dim the rest.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A set of things laid out as planets on rings round a hub. The ring lines turn slowly, each planet takes its colour from where it sits between the two accents, and picking one sends rings out from it and opens a note beside it. Chips under the map dim every planet outside a group.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type OrbitItem = {
  /** The name, shown in the note and read out for the planet. */
  label: string
  /** A sentence shown in the note. */
  detail?: string
  /** The group a chip filters by. */
  group?: string
  /** What sits on the planet. Without it the first two letters are used. */
  icon?: React.ReactNode
}

export type OrbitPickerProps = {
  /** The planets, most important first: the first ones sit nearest the hub. */
  items?: OrbitItem[]
  /** How many planets a ring holds. */
  perRing?: number
  /** Radius of the innermost ring, as a share of the outermost. */
  inner?: number
  /** Seconds the ring lines take to turn once. 0 holds them still. */
  spin?: number
  /** Seconds between picks made by itself, until someone picks. 0 turns it off. */
  autoplay?: number
  /** Colour of the planets on the left. Any CSS colour. */
  color?: string
  /** Colour of the planets on the right. */
  colorTo?: string
  /** Show the group chips under the map. */
  filters?: boolean
  /** What sits in the hub. */
  center?: React.ReactNode
  /** The accessible name of the whole map. */
  label?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `perRing` (Planets on a ring): a number from 3 to 8 in steps of 1. Default 5.
- `inner` (Inner ring size): a number from 0.3 to 0.6 in steps of 0.02. Default 0.42.
- `spin` (Ring turn, seconds): a number from 0 to 90 in steps of 5. Default 40.
- `autoplay` (Picks by itself every, seconds): a number from 0 to 6 in steps of 0.2. Default 2.6.
- `filters` (Group chips): true or false. Default true.
- `color` (First colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `colorTo` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Every planet and chip is a button with a name and a pressed state, reached by Tab; the open note describes its planet and Escape closes it. With reduced motion the rings do not turn, nothing is picked by itself and the note appears without a spring.

## Done when

- The file exports `OrbitPicker` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
