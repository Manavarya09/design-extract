Build a React animated effect called `ScriptedCard`: "Scripted card".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A pinned section where scrolling moves one card through a script: it goes to one side, turns a quarter turn, holds beside a panel of figures, then returns and grows as the background darkens.

## How it works

Written for this library by the designlang author; no third-party code. designlang effects: Scripted card. Reworked from one of our own sites. A pinned section where scrolling moves one membership card through a short script. It starts beside the opening words, travels to one side while it turns a quarter turn, holds upright beside a panel of figures, then turns back, returns to the centre and grows while the background goes dark and the closing words arrive. Follows whatever scrolls it, a box or the window.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ScriptedCardFigure = {
  /** The figure, set large. Keep it to a few characters. */
  value: string
  /** What the figure counts. */
  label: string
  /** One more line under it. */
  note?: string
}

export type ScriptedCardProps = {
  /** The side the card travels to. The opening words sit on this side, the figures on the other. */
  side?: "left" | "right"
  /** How long the script lasts, in heights of the scrolling area. */
  distance?: number
  /** How large the card is at the end. 1 is the size it starts at. */
  grow?: number
  /** The name printed on the drawn card. */
  holder?: string
  /** Colour of the light behind the card at the end. Any CSS colour. */
  glow?: string
  /** The name of the club printed on the drawn card. */
  club?: string
  /** A short line above the opening headline. */
  eyebrow?: string
  /** The opening headline. */
  title?: string
  /** A sentence or two under it. */
  body?: string
  /** The heading over the figures. */
  figuresTitle?: string
  /** The figures the card holds beside. Three read best. */
  figures?: ScriptedCardFigure[]
  /** The closing headline, shown on the dark background. */
  closingTitle?: string
  /** A line under it. */
  closingBody?: string
  /** A link or button under the closing words. */
  action?: React.ReactNode
  /** Your own card, in place of the drawn one. Drawn 20em wide by 12.6em tall. */
  card?: React.ReactNode
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `side` (Card travels to): one of "left", "right". Default "left".
- `distance` (Scroll length, heights of the view): a number from 1.5 to 5 in steps of 0.25. Default 3.
- `grow` (Size at the end): a number from 1 to 2 in steps of 0.05. Default 1.5.
- `holder` (Name on the card): text. Default "Mina Okafor".
- `glow` (Light behind the card at the end): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The opening words, the figures and the closing words are ordinary headings, a list and a link in reading order, so a screen reader gets all of them whatever the scroll position; the card is announced once as a picture with the holder's name. Nothing needs a pointer: it follows the scroll position of the page or box it is in, and tabbing to the closing link scrolls it into view. With reduced motion nothing pins or moves: the words and the card, the figures and the dark closing block are laid out one after the other.

## Done when

- The file exports `ScriptedCard` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
