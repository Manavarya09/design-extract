Build a React animated effect called `PointerGlow`: "Pointer glow".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/pointer-glow.json
```

It writes `components/effects/pointer-glow.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card lit by a soft glow that follows the pointer, with the border brightening nearest to it. Neighbouring cards answer as the pointer nears them.

## How it works

A card or section lit by a soft glow that follows the pointer: a wash of colour inside, and a brighter line on the part of the border nearest the pointer. Cards side by side each answer as the pointer nears them, and when no pointer is about the light drifts across them slowly on its own.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `PointerGlow`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PointerGlowProps = {
  /** Width of the glow, in pixels. */
  size?: number
  /** How strong the light is, from 0 to 1. */
  strength?: number
  /** Colour of the light inside. Any CSS colour. */
  color?: string
  /** Colour of the light on the border. */
  lineColor?: string
  /** Light the border nearest the pointer as well. */
  border?: boolean
  /** Seconds the glow takes to catch up with the pointer. */
  smooth?: number
  /** Drift across the cards when there is no pointer. */
  idle?: boolean
  /** The element to render. */
  as?: React.ElementType
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `PointerGlow`: `size = 320`, `strength = 0.6`, `color = "var(--primary)"`, `lineColor = "var(--ring)"`, `border = true`, `smooth = 0.12`, `idle = true`

## Settings

Each of these is a prop, with this range and default:

- `size` (Glow size, px): a number from 120 to 640 in steps of 20. Default 320.
- `strength` (Strength): a number from 0.1 to 1 in steps of 0.05. Default 0.6.
- `color` (Colour inside): a CSS colour, by default a theme variable. Default "var(--primary)".
- `lineColor` (Colour on the border): a CSS colour, by default a theme variable. Default "var(--ring)".
- `border` (Light the border): true or false. Default true.
- `smooth` (Catch-up time, seconds): a number from 0.02 to 0.6 in steps of 0.02. Default 0.12.
- `idle` (Drift when idle): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PointerGlow key={feature.title} as="li" {...props} size={…} className="flex h-[25rem] flex-col rounded-card border-2 border-border bg-card p-7">
<PointerGlow key={feature.title} as="li" {...props} className="rounded-card border border-border bg-card p-6">
```

## Keyboard and screen readers

The glow is two decorative layers hidden from screen readers; the content inside is ordinary content and nothing needs a pointer to be read or used. With reduced motion there is no glow and nothing follows the pointer.

## Done when

- The file exports `PointerGlow` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
