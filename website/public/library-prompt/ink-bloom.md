Build a React animated effect called `InkBloom`: "Ink bloom".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/ink-bloom.json
```

It writes `components/effects/ink-bloom.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A shader background of two inks unfurling in still water: curling plumes that fold and thin into wisps, glow at their edges and stir under the pointer.

## How it works

Two inks dropped into still water: slow plumes that curl, fold and thin into wisps, with the page showing through between them. The inks keep to themselves where they meet, thin ink glows at its edge, and the pointer stirs the water around it. Falls back to still CSS gradients without WebGL.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `InkBloom`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type InkBloomProps = {
  /** How fast the ink moves. 1 is a slow unfurl. */
  speed?: number
  /** Size of the plumes. 1 puts three or four across a hero. */
  scale?: number
  /** How much of the page the ink covers, 0 to 1. */
  density?: number
  /** How hard the plumes curl and fold, 0 to 2. */
  curl?: number
  /** First ink. Any CSS colour. */
  color?: string
  /** Second ink. */
  secondColor?: string
  /** Light at the thin edges of the ink, 0 to 1. */
  glow?: number
  /** Whether the pointer stirs the ink. */
  stir?: boolean
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `InkBloom`: `speed = 1`, `scale = 1`, `density = 0.55`, `curl = 1`, `color = "var(--primary)"`, `secondColor = "var(--ring)"`, `glow = 0.7`, `stir = true`

## Settings

Each of these is a prop, with this range and default:

- `density` (Ink cover): a number from 0.1 to 1 in steps of 0.05. Default 0.55.
- `curl` (Curl): a number from 0 to 2 in steps of 0.1. Default 1.
- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `scale` (Plume size): a number from 0.5 to 2.5 in steps of 0.1. Default 1.
- `glow` (Edge glow): a number from 0 to 1 in steps of 0.05. Default 0.7.
- `color` (First ink): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second ink): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<InkBloom {...rest} className="size-full" />
<InkBloom {...rest} className="grid place-items-center px-6 py-20 text-center">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion one still picture is drawn and the pointer does not stir it. Without WebGL it shows still gradients in the same colours.

## Done when

- The file exports `InkBloom` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
