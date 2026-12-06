Build a React animated effect called `StaggeredText`: "Staggered reveal".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A heading that arrives by letter, word or line: rising from the baseline, coming into focus, fading or dropping in, each piece lit as it lands.

## How it works

A heading that arrives piece by piece: letter by letter, word by word or line by line. Each piece rises out of the baseline, comes into focus, fades or drops into place, on a long ease-out so it lands instead of stopping. Each piece arrives lit in an accent colour and cools to the text colour.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StaggeredTextProps = {
  text?: string
  /** The pieces that arrive one after another. Lines only break between words. */
  by?: "letter" | "word" | "line"
  /** How a piece arrives: up from the baseline, into focus, a plain fade, or dropped with a slight turn. */
  style?: Entrance
  /** Seconds between one letter and the next. Words wait 2.5 times as long, lines 4 times. */
  stagger?: number
  /** Seconds one piece takes to land. */
  duration?: number
  /** When it runs: once it is on screen, or as soon as it is on the page. */
  trigger?: "view" | "mount"
  /** The colour a piece is lit in as it lands, before it cools to the text colour. Any CSS colour. */
  glow?: string
  /** Seconds the finished line stays before it leaves and arrives again. 0 runs it once. */
  repeat?: number
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Fewer no-shows, fuller days".
- `style` (Entrance): one of "rise", "blur", "fade", "drop". Default "rise".
- `by` (Piece by piece): one of "letter", "word", "line". Default "letter".
- `stagger` (Delay between letters, seconds): a number from 0 to 0.12 in steps of 0.005. Default 0.03.
- `duration` (Duration, seconds): a number from 0.2 to 2.4 in steps of 0.1. Default 0.9.
- `glow` (Lit colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `repeat` (Repeat after, seconds (0 is once)): a number from 0 to 6 in steps of 0.5. Default 0.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Screen readers get the whole text once; the moving pieces are hidden from them. Nothing here takes focus. With reduced motion the text is simply there, finished, and does not repeat.

## Done when

- The file exports `StaggeredText` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
