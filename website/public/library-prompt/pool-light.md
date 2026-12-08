Build a React animated effect called `PoolLight`: "Pool light".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/pool-light.json
```

It writes `components/effects/pool-light.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The web of bright, wavering lines sunlight draws on a pool floor: thin filaments that braid, part and rejoin, with a ripple under the pointer.

## How it works

Three bent wave trains are summed and the line where they cancel is lit, so thin filaments braid, part and rejoin as the phases slide; a fainter, larger web sits underneath for depth and the pointer sends a ripple through it. Falls back to a still CSS gradient without WebGL.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `PoolLight`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PoolLightProps = {
  /** Size of the cells in the web. 1 puts four or five down a hero. */
  scale?: number
  /** How fast the water moves. 1 is a calm pool; 0 holds it still. */
  speed?: number
  /** How thin the filaments are, 0 (soft) to 1 (hair fine). */
  sharpness?: number
  /** How strong the light is, 0 to 1.5. */
  brightness?: number
  /** Colour of the dimmer web. Any CSS colour. */
  color?: string
  /** Colour of the brightest lines and crossings. */
  crestColor?: string
  /** Show the fainter, larger web underneath. */
  depth?: boolean
  /** Whether the pointer sends a ripple through the web. */
  pointerRipple?: boolean
  /** How much the light dims behind the centre, where words go, 0 to 1. */
  calm?: number
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `PoolLight`: `scale = 1`, `speed = 1`, `sharpness = 0.6`, `brightness = 1`, `color = "var(--primary)"`, `crestColor = "var(--ring)"`, `depth = true`, `pointerRipple = true`, `calm = 0.5`

## Settings

Each of these is a prop, with this range and default:

- `scale` (Cell size): a number from 0.5 to 2.5 in steps of 0.1. Default 1.
- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `sharpness` (Sharpness): a number from 0 to 1 in steps of 0.05. Default 0.6.
- `brightness` (Brightness): a number from 0.2 to 1.5 in steps of 0.05. Default 1.
- `crestColor` (Bright lines): a CSS colour, by default a theme variable. Default "var(--ring)".
- `depth` (Depth layer): true or false. Default true.
- `pointerRipple` (Pointer ripple): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PoolLight {...rest} scale={…} calm={0} className="size-full" />
<PoolLight {...rest} className="grid place-items-center px-6 py-20 text-center">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. Nothing needs the pointer or keyboard. With reduced motion one still picture of the light is drawn and the pointer does nothing.

## Done when

- The file exports `PoolLight` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
