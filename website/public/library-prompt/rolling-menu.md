Build a React animated effect called `RollingMenu`: "Rolling menu".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A full-area site menu: the overlay wipes in, very large links rise in one after another, and each link's letters roll over when you point at or focus it.

## How it works

A site menu that fills its own box. The button opens an overlay that wipes in behind a leading sheet of colour; very large links rise into place one after another. Pointing at a link, or focusing it, rolls its letters: the word slides up out of a slot while a copy rolls in beneath, letter by letter, and an index number and an arrow slide in beside it.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RollingMenuItem = { label: string; href: string }

export type RollingMenuProps = {
  /** The large links. */
  items?: RollingMenuItem[]
  /** Small links at the foot of the overlay. */
  secondary?: RollingMenuItem[]
  /** Lines of contact details at the foot of the overlay. */
  contact?: string[]
  /** Seconds between one large link arriving and the next. */
  stagger?: number
  /** Seconds one letter takes to roll. */
  roll?: number
  /** Seconds the overlay takes to wipe in or out. */
  wipe?: number
  /** The overlay's colours: the page's own, the accent, or text and page swapped. */
  tone?: "page" | "accent" | "inverted"
  /** The edge the overlay wipes in from. */
  from?: "top" | "bottom" | "left" | "right"
  /** The name screen readers give the navigation. */
  label?: string
  /** Opens, rolls through the links and closes on a loop until someone uses it. */
  autoPlay?: boolean
  className?: string
  /** The page the menu sits over. */
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `tone` (Overlay colour): one of "page", "inverted", "accent". Default "page".
- `from` (Wipes in from): one of "top", "bottom", "left", "right". Default "top".
- `roll` (Letter roll, seconds): a number from 0.2 to 1 in steps of 0.05. Default 0.45.
- `stagger` (Gap between links, seconds): a number from 0 to 0.25 in steps of 0.01. Default 0.07.
- `wipe` (Wipe, seconds): a number from 0.3 to 1.6 in steps of 0.05. Default 0.8.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The button states whether the menu is open; the overlay is a labelled navigation whose links cannot be reached while it is closed. While open, Tab stays inside it, the page behind is inert, and Escape closes it and returns focus to the button. Each link is read once by its plain name. With reduced motion it opens and closes at once and the letters do not roll.

## Done when

- The file exports `RollingMenu` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
