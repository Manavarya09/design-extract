Build a React animated effect called `GradientText`: "Moving gradient text".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/gradient-text.json
```

It writes `components/effects/gradient-text.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Text filled with a gradient of theme colours that drifts through the letters, along a line or turning about a point, with a soft bloom, and follows the pointer.

## How it works

The pointer can steer it: the drift turns to flow toward it, or the turning point follows.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `GradientText`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type GradientTextProps = {
  text?: string
  /** The movement: a drift along a line, or a slow turn about a point. */
  mode?: "linear" | "conic"
  /** How fast it moves. 1 is one pass of the colours in about eight seconds. */
  speed?: number
  /** The direction the colours travel, in degrees. 90 is left to right. */
  angle?: number
  /** First colour. Any CSS colour; theme variables keep it on brand. */
  from?: string
  /** Middle colour. */
  via?: string
  /** Last colour. */
  to?: string
  /** How far one pass of the colours stretches, as a multiple of the text's size. */
  spread?: number
  /** Let the pointer steer the gradient. */
  steer?: boolean
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
  /** Used instead of `text` when given. Plain text works best. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `GradientText`: `text = "Booking that runs itself"`, `mode = "linear"`, `speed = 1`, `angle = 100`, `from = "var(--foreground)"`, `via = "var(--primary)"`, `to = "var(--ring)"`, `spread = 1.5`, `steer = true`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Booking that runs itself".
- `mode` (Movement): one of "linear", "conic". Default "linear".
- `speed` (Speed): a number from 0.2 to 4 in steps of 0.1. Default 1.
- `spread` (Spread): a number from 0.5 to 3 in steps of 0.1. Default 1.5.
- `via` (Middle colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `steer` (Pointer steers it): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<GradientText as="h2" className="relative text-[6.5rem] leading-[1] font-pack-display tracking-display text-balance" {...props} />
<GradientText as="h2" className="mt-4 text-display font-pack-display tracking-display text-balance" {...props} />
```

## Keyboard and screen readers

The text is ordinary text, read once by a screen reader. Nothing here takes focus, and the pointer only changes the colouring. With reduced motion the gradient is still and does not follow the pointer.

## Done when

- The file exports `GradientText` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
