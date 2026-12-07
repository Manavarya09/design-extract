Build a React animated effect called `ScrollEntrance`: "Scroll entrance".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A wrapper that brings its children in as they scroll into view: rising, sliding, growing, wiped open or coming into focus, one after another.

## How it works

A wrapper that brings its direct children in when it scrolls into view: rising, sliding from a side, growing, wiped open or coming into focus, one after another if you ask. It watches the nearest scrolling ancestor, so it works inside a panel as well as on the page.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ScrollEntranceProps = {
  /** How the children arrive. */
  style?: "rise" | "slide-left" | "slide-right" | "scale" | "clip" | "blur"
  /** How far they travel, in pixels. For "blur" it also sets the blur, for "scale" the starting size. */
  distance?: number
  /** Seconds each child takes. */
  duration?: number
  /** Seconds between one direct child starting and the next. 0 brings them in together. */
  stagger?: number
  /** Run only the first time; otherwise it plays again each time it comes back into view. */
  once?: boolean
  /** How much of the wrapper must be in view before it starts, from 0 to 1. */
  amount?: number
  /** The curve of the movement. */
  easing?: keyof typeof EASINGS
  /** The element to render. */
  as?: React.ElementType
  className?: string
  /** Each direct child must be an element; text on its own is not moved. */
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `style` (Style (the cards)): one of "rise", "slide-left", "slide-right", "scale", "clip", "blur". Default "rise".
- `distance` (Distance, px): a number from 0 to 120 in steps of 4. Default 28.
- `duration` (Duration, seconds): a number from 0.2 to 2 in steps of 0.05. Default 0.7.
- `stagger` (Delay between children, seconds): a number from 0 to 0.4 in steps of 0.01. Default 0.09.
- `easing` (Easing): one of "smooth", "gentle", "spring". Default "smooth".
- `amount` (Share in view before it starts): a number from 0 to 1 in steps of 0.05. Default 0.25.
- `once` (Only the first time): true or false. Default false.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The children are ordinary content in their normal order, and nothing is hidden from screen readers. Before it runs they are only made transparent, and only when motion is allowed, so with reduced motion everything is shown at once and nothing moves.

## Done when

- The file exports `ScrollEntrance` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
