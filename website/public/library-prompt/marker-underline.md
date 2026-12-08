Build a React animated effect called `MarkerUnderline`: "Marker".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/marker-underline.json
```

It writes `components/effects/marker-underline.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Draws a hand-made stroke on a few words when they come on screen: a wobbly underline, a highlighter band, a loose loop round them or a strike.

## How it works

The stroke is a path made in code from a seeded wobble, so each one differs but the server and the browser draw the same one. Words that break across lines: the wrapped words stay ordinary inline text and may wrap. Every variant is drawn per line: the component reads the box of each line of the words and gives each its own stroke, drawn one after the other (the loop becomes one loop per line).

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `MarkerUnderline`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MarkerUnderlineProps = {
  /** The words to mark. */
  children?: React.ReactNode
  /** The kind of stroke. */
  variant?: "underline" | "highlighter" | "circle" | "strike"
  /** Colour of the stroke. Any CSS colour. */
  color?: string
  /** Thickness of the stroke in px; for the highlighter, how tall the band is. */
  thickness?: number
  /** Seconds the stroke takes to draw. */
  duration?: number
  /** Seconds to wait before drawing. */
  delay?: number
  /** How unsteady the hand is, 0 (ruled) to 1. */
  wobble?: number
  /** When it draws: once it is on screen, or each time it is pointed at. */
  trigger?: "view" | "hover"
  /** Draw it again every few seconds. */
  loop?: boolean
  /** Changes the shape of the wobble; give two marks different numbers. */
  seed?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `MarkerUnderline`: `variant = "underline"`, `color = "var(--ring)"`, `thickness = 3`, `duration = 0.7`, `delay = 0.2`, `wobble = 0.5`, `trigger = "view"`, `loop = false`, `seed = 1`

## Settings

Each of these is a prop, with this range and default:

- `variant` (Stroke): one of "underline", "highlighter", "circle", "strike". Default "underline".
- `color` (Colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `thickness` (Thickness, px): a number from 1 to 8 in steps of 0.5. Default 3.
- `duration` (Duration, seconds): a number from 0.2 to 2.5 in steps of 0.1. Default 0.7.
- `delay` (Delay, seconds): a number from 0 to 2 in steps of 0.1. Default 0.2.
- `wobble` (Wobble): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `trigger` (Draws): one of "view", "hover". Default "view".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MarkerUnderline {...rest} loop variant="circle" color="var(--primary)" thickness={5} className="whitespace-nowrap">
<MarkerUnderline {...rest} loop seed={4} delay={later} thickness={…} className="whitespace-nowrap">
<MarkerUnderline {...rest}>
```

## Keyboard and screen readers

The words stay ordinary text and read as part of the sentence; the strokes are decoration and hidden from screen readers. Nothing here needs the keyboard. With reduced motion the strokes are shown already drawn.

## Done when

- The file exports `MarkerUnderline` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
