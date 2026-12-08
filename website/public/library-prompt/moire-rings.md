Build a React animated effect called `MoireRings`: "Moiré rings".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/moire-rings.json
```

It writes `components/effects/moire-rings.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A shader background of fine concentric rings in two colours whose centres drift past each other, so the lines interfere in slowly shifting patterns.

## How it works

Two or three sets of fine concentric rings whose centres drift slowly past each other, so the lines interfere and the pattern between them keeps shifting. The spacing breathes, crossings brighten, and one centre follows the pointer. Falls back to still CSS rings without WebGL.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `MoireRings`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MoireRingsProps = {
  /** Distance between rings, in pixels. */
  spacing?: number
  /** Thickness of each line, in pixels. */
  thickness?: number
  /** How many sets of rings: 2 or 3. */
  sets?: number
  /** How fast the centres drift. 1 is slow. */
  speed?: number
  /** How far the centres wander from the middle, 0 to 1 of the shorter side. */
  drift?: number
  /** Colour of the first set. Any CSS colour. */
  color?: string
  /** Colour of the second set. */
  secondColor?: string
  /** Whether the second set's centre follows the pointer. */
  follow?: boolean
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `MoireRings`: `spacing = 12`, `thickness = 1.6`, `sets = 2`, `speed = 1`, `drift = 0.3`, `color = "var(--primary)"`, `secondColor = "var(--ring)"`, `follow = true`

## Settings

Each of these is a prop, with this range and default:

- `spacing` (Ring spacing, px): a number from 6 to 40 in steps of 1. Default 12.
- `thickness` (Line thickness, px): a number from 0.6 to 5 in steps of 0.1. Default 1.6.
- `sets` (Sets of rings): a number from 2 to 3 in steps of 1. Default 2.
- `speed` (Drift speed): a number from 0 to 5 in steps of 0.1. Default 1.
- `drift` (Drift distance): a number from 0 to 0.6 in steps of 0.02. Default 0.3.
- `color` (First colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MoireRings {...rest} className="size-full" />
<MoireRings {...rest} className="grid place-items-center px-6 py-20">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it, so set text on a panel. With reduced motion one still picture is drawn and no centre follows the pointer. Without WebGL it shows still rings in the same colours.

## Done when

- The file exports `MoireRings` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
