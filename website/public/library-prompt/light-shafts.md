Build a React animated effect called `LightShafts`: "Light shafts".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Beams of light falling from a top corner or the top centre, with fine rays inside them, slowly swaying and breathing, and dust drifting in the light.

## How it works

Beams of light fall from a top corner or the top centre: broad shafts with finer rays inside them and a second, fainter set in another colour. They sway slowly and breathe, with dust drifting where the light is. On a dark page the light is added and glows; on a light page it is a tint. Falls back to a still CSS gradient where WebGL is not available.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LightShaftsProps = {
  /** Where the light comes from. */
  origin?: "left" | "center" | "right"
  /** How many beams, 1 to 12. */
  beams?: number
  /** How wide the fan of beams opens, in degrees. */
  spread?: number
  /** How fast the beams sway and breathe. */
  speed?: number
  /** How strong the light is, 0 to 1. */
  intensity?: number
  /** Colour of the light. Any CSS colour. */
  color?: string
  /** Colour of the second, fainter set of beams. */
  secondColor?: string
  /** Show dust drifting in the beams. */
  motes?: boolean
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `origin` (Light comes from): one of "left", "center", "right". Default "left".
- `intensity` (Intensity): a number from 0.1 to 1 in steps of 0.05. Default 0.7.
- `beams` (Beams): a number from 1 to 12 in steps of 1. Default 6.
- `spread` (Spread, degrees): a number from 15 to 110 in steps of 5. Default 60.
- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `color` (Colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `motes` (Dust): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The light is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. It does not react to the pointer or keyboard. With reduced motion one still picture of the beams is drawn.

## Done when

- The file exports `LightShafts` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
