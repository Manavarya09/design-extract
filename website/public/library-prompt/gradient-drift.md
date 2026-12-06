Build a React animated effect called `GradientDrift`: "Gradient drift".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A background of large, soft colour fields that drift and fold over each other like cloth, with fine bright creases, in two theme colours.

## How it works

A background of large, soft colour fields that drift and fold over each other like cloth, with fine bright creases along the folds. On a dark page the two colours glow; on a light page they tint. It bends gently toward the pointer, stays quieter behind the centre so text reads, and falls back to still CSS gradients where WebGL is not available.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type GradientDriftProps = {
  /** How fast the fields move. 1 is a slow drift. */
  speed?: number
  /** Size of the colour fields. 1 fills a hero with four or five of them. */
  scale?: number
  /** How far the colours stray from the page colour, 0 to 1. */
  intensity?: number
  /** First colour. Any CSS colour. */
  color?: string
  /** Second colour, folded into the first. */
  secondColor?: string
  /** Fine grain over the fields, 0 to 1. A little also stops banding. */
  grain?: number
  /** How much the fields bend toward the pointer, 0 to 1. */
  pointer?: number
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `intensity` (Intensity): a number from 0.1 to 1 in steps of 0.05. Default 0.8.
- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `scale` (Field size): a number from 0.5 to 2.5 in steps of 0.1. Default 1.
- `color` (First colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `grain` (Grain): a number from 0 to 1 in steps of 0.05. Default 0.25.
- `pointer` (Pull toward the pointer): a number from 0 to 1 in steps of 0.05. Default 0.5.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. The colour is held back behind the centre so text keeps its contrast. With reduced motion one still picture is drawn and it does not follow the pointer.

## Done when

- The file exports `GradientDrift` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
