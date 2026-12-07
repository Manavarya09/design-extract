Build a React animated effect called `LeaningGallery`: "Leaning gallery".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A sideways row of tall picture cards you drag or flick; the cards lean and stretch with the speed and the pictures slide inside their frames.

## How it works

A row of tall picture cards that scrolls sideways. Drag or flick it and it keeps going, slowing under friction; a trackpad, a wheel held sideways and the arrow keys work too. While it moves the cards lean and stretch a little in proportion to the speed and ease back as it slows, and each picture slides inside its frame. A thin line and a count show how far along the row is. With reduced motion it is an ordinary scrolling row.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LeaningGalleryItem = {
  /** Name of the card, shown under the picture. */
  title: string
  /** A short second line: a place, a year. */
  note?: string
  /** The picture. Without one a small drawn scene in the theme's colours is used. */
  picture?: React.ReactNode
  /** Where the card leads. With one the card is a link. */
  href?: string
}

export type LeaningGalleryProps = {
  /** The cards, in order. */
  items?: LeaningGalleryItem[]
  /** Width of a card in pixels. Narrower on a small screen. */
  cardWidth?: number
  /** Space between cards, in pixels. */
  gap?: number
  /** Lean of the cards, in degrees, at a speed of 1000 pixels a second. */
  skew?: number
  /** Extra width of a card at that speed. 0.06 is six per cent. */
  stretch?: number
  /** How much speed is kept from one frame to the next after a flick. Nearer 1 glides further. */
  friction?: number
  /** How far each picture slides inside its frame as it crosses the row, in pixels. */
  parallax?: number
  /** Glide back and forth by itself until someone touches it. */
  autoplay?: boolean
  /** Name of the row for screen readers. */
  label?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `skew` (Lean, degrees): a number from 0 to 12 in steps of 0.5. Default 5.
- `stretch` (Stretch): a number from 0 to 0.2 in steps of 0.01. Default 0.06.
- `friction` (Glide after a flick): a number from 0.85 to 0.99 in steps of 0.01. Default 0.94.
- `parallax` (Picture slide, px): a number from 0 to 100 in steps of 5. Default 40.
- `cardWidth` (Card width, px): a number from 180 to 420 in steps of 10. Default 280.
- `gap` (Gap, px): a number from 8 to 64 in steps of 4. Default 24.
- `autoplay` (Glide by itself): true or false. Default false.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The cards are a list in order and each can take focus; the left and right arrow keys move one card at a time, Home and End go to the ends, and the row scrolls to follow. With reduced motion it is an ordinary scrolling row with its scrollbar: nothing leans, stretches, slides or glides by itself.

## Done when

- The file exports `LeaningGallery` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
