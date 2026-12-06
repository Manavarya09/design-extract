Build a React animated effect called `TypedLine`: "Typed line".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Types a phrase, holds it, deletes it and types the next, with a lit caret, letters that glow as they land and a human rhythm. The layout never jumps.

## How it works

Types a phrase, holds it, deletes it and types the next, with a caret. The keystrokes are slightly uneven and rest after punctuation, the way a person types. The caret is lit and the newest letters glow before they cool. Room for the tallest phrase is kept, so nothing below moves.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TypedLineProps = {
  /** The phrases, typed one after another. When given, it is used instead of `text`. */
  phrases?: string[]
  /** The same phrases as one string, separated by a | character. */
  text?: string
  /** Characters typed a second, on average. */
  speed?: number
  /** Seconds a finished phrase stays before it is deleted. */
  hold?: number
  /** Start again after the last phrase. When off, the last phrase stays. */
  loop?: boolean
  /** The shape of the caret. */
  caret?: keyof typeof CARETS
  /** The colour of the caret, its glow and the newest letters. Any CSS colour. */
  caretColor?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `text` (Phrases, separated by |): text. Default "book a visit in under a minute.|move an appointment without calling.|join the waiting list for an earlier slot.".
- `speed` (Speed, characters a second): a number from 4 to 40 in steps of 1. Default 16.
- `hold` (Hold, seconds): a number from 0.4 to 5 in steps of 0.1. Default 1.8.
- `caret` (Caret): one of "bar", "block", "underscore". Default "bar".
- `caretColor` (Caret and glow colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `loop` (Repeat): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Screen readers get every phrase once, as plain text; the typing and the caret are hidden from them. Nothing here takes focus. With reduced motion the first phrase is shown complete and the caret does not blink.

## Done when

- The file exports `TypedLine` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
