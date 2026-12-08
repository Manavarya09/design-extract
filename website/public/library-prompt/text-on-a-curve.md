Build a React animated effect called `TextOnACurve`: "Text on a curve".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/text-on-a-curve.json
```

It writes `components/effects/text-on-a-curve.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A line of text set along a wave, an arch or a circle, repeated to fill the path and moving along it without a seam. The circle makes a turning badge.

## How it works

The drawing scales with its box; the font size is in the drawing's own units (the wave and the arch are 1000 wide, the circle is 500 across). Whatever you pass as children is placed in the middle, which is where a badge's mark goes.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TextOnACurve`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TextOnACurveProps = {
  text?: string
  /** The path the text follows. */
  shape?: "wave" | "arc" | "circle"
  /** How fast the text moves along the path. Negative runs it backwards, 0 holds it still. */
  speed?: number
  /** How strongly the path bends: wave height, arch height, or ring size. 0 to 1. */
  curve?: number
  /** Font size in the drawing's units (the wave and arch are 1000 wide, the circle 500). */
  fontSize?: number
  /** Space on each side of the separator, in the same units. */
  gap?: number
  /** A mark drawn between repeats. Empty for none. */
  separator?: string
  /** Whether the text slows to a stop while pointed at. */
  pauseOnHover?: boolean
  /** Colour of the text. Any CSS colour. */
  color?: string
  /** Colour of the separator. Any CSS colour. */
  separatorColor?: string
  /** Placed in the middle of the drawing; meant for the circle. */
  children?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `TextOnACurve`: `text = "Book online"`, `shape = "wave"`, `speed = 1`, `curve = 0.6`, `fontSize = 40`, `gap = 22`, `separator = "•"`, `pauseOnHover = true`, `color = "var(--foreground)"`, `separatorColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Book online".
- `shape` (Shape): one of "wave", "arc", "circle". Default "wave".
- `speed` (Speed (negative runs backwards)): a number from -3 to 3 in steps of 0.1. Default 1.
- `curve` (Bend): a number from 0 to 1 in steps of 0.05. Default 0.6.
- `fontSize` (Font size, drawing units): a number from 20 to 72 in steps of 1. Default 40.
- `gap` (Gap between repeats): a number from 0 to 80 in steps of 2. Default 22.
- `pauseOnHover` (Stop when pointed at): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TextOnACurve {...rest} shape="wave" curve={1} fontSize={64} gap={30} speed={…} className="font-semibold" />
<TextOnACurve {...rest} shape="circle" curve={1} fontSize={50} className="w-[470px] font-semibold tracking-tight">
<TextOnACurve {...rest} className="w-56 shrink-0 font-medium sm:w-64">
```

## Keyboard and screen readers

Screen readers get the text once; the drawing with its repeats is hidden from them. Nothing here needs the keyboard. With reduced motion the text sits still on its path.

## Done when

- The file exports `TextOnACurve` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
