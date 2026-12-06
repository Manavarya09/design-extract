Build a React animated effect called `RadialMenu`: "Radial menu".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A round button that opens its actions on an arc around it: each flies out from the centre on a spring, curling and turning, and they return in reverse order.

## How it works

A round button that opens its actions on an arc around it. Each one flies out from the centre along a curling path on a spring, turning as it goes, one after another; closing sends them back in the reverse order. The arc can be a full circle, a half or a quarter, facing any way.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RadialMenuItem = {
  /** The action's name: its accessible name, and the words on its label. */
  label: string
  /** The picture on the button, usually an SVG drawn in currentColor. */
  icon: React.ReactNode
  /** Called when this action is chosen. */
  onSelect?: () => void
}

export type RadialMenuProps = {
  /** The actions, in order round the arc. */
  items?: RadialMenuItem[]
  /** Distance from the centre to the actions, in pixels. It grows if they would touch and shrinks to stay inside the parent element. */
  radius?: number
  /** How much of a circle the actions cover, in degrees: 360, 180 or 90, or anything between. */
  arc?: number
  /** Which way the middle of the arc faces. */
  direction?: "up" | "up-right" | "right" | "down-right" | "down" | "down-left" | "left" | "up-left"
  /** Width of an action button, in pixels. */
  itemSize?: number
  /** Seconds between one action setting off and the next. */
  stagger?: number
  /** Roughly how long, in seconds, an action takes to arrive. */
  duration?: number
  /** How far the spring overshoots, from 0 (none) to 0.7. */
  bounce?: number
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  /** Open at the start, when you do not. */
  defaultOpen?: boolean
  /** Open by itself shortly after it appears, leaving focus where it was. */
  openOnMount?: boolean
  /** Open and close by itself until someone uses it. Never moves focus. */
  autoplay?: boolean
  /** Called when it opens or closes. */
  onOpenChange?: (open: boolean) => void
  /** Called with the position of the chosen action. */
  onSelect?: (index: number) => void
  /** The name of the button and its menu for screen readers. */
  label?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `arc` (Arc, degrees): one of 360, 180, 90. Default 360.
- `direction` (Faces): one of "up", "up-right", "right", "down-right", "down", "down-left", "left", "up-left". Default "up".
- `radius` (Radius, px): a number from 60 to 150 in steps of 2. Default 96.
- `itemSize` (Button size, px): a number from 36 to 64 in steps of 2. Default 48.
- `stagger` (Delay between buttons, seconds): a number from 0 to 0.15 in steps of 0.005. Default 0.045.
- `duration` (Duration, seconds): a number from 0.2 to 1.2 in steps of 0.05. Default 0.5.
- `bounce` (Bounce): a number from 0 to 0.7 in steps of 0.05. Default 0.4.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The button says whether its menu is open; opening it moves focus to the first action, arrow keys move round the ring, Escape closes and returns focus, and a press elsewhere closes it. Each action is a named button, and closed ones cannot be reached. With reduced motion it opens and closes without flight.

## Done when

- The file exports `RadialMenu` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
