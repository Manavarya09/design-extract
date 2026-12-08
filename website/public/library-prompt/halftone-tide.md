Build a React animated effect called `HalftoneTide`: "Halftone tide".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/halftone-tide.json
```

It writes `components/effects/halftone-tide.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A print-style screen of round dots that swell and shrink as slow bands of light cross it, in two colours, with a swell under the pointer.

## How it works

A print-style halftone background: a turned grid of round dots whose size follows slow bands of light crossing the frame, so the dots swell into near-solid colour at the crest and shrink to pinpoints in the troughs. The dot colour runs from one theme colour to another, the pointer raises a local swell, and a second screen can be laid over the first like a second printing plate. Falls back to a still CSS gradient without WebGL.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `HalftoneTide`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HalftoneTideProps = {
  /** Distance between dot centres, in pixels. */
  pitch?: number
  /** Angle of the dot grid, in degrees. */
  angle?: number
  /** Size of the bands of light. 1 puts two or three across a hero. */
  waveScale?: number
  /** How fast the light moves. 1 is a slow tide; 0 holds it still. */
  speed?: number
  /** How hard the light and dark separate. 1 is soft, 2 is stark. */
  contrast?: number
  /** Dot colour in the shadows. Any CSS colour. */
  color?: string
  /** Dot colour at the crest. */
  crestColor?: string
  /** 1 for a single screen, 2 for a second plate at another angle. */
  screens?: 1 | 2
  /** Whether the pointer raises a swell under it. */
  pointerSwell?: boolean
  /** How much the dots shrink behind the centre, where words go, 0 to 1. */
  calm?: number
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `HalftoneTide`: `pitch = 14`, `angle = 28`, `waveScale = 1`, `speed = 1`, `contrast = 1.1`, `color = "var(--primary)"`, `crestColor = "var(--ring)"`, `screens = 1`, `pointerSwell = true`, `calm = 0.5`

## Settings

Each of these is a prop, with this range and default:

- `pitch` (Dot pitch, px): a number from 8 to 40 in steps of 1. Default 14.
- `angle` (Screen angle, degrees): a number from 0 to 90 in steps of 1. Default 28.
- `waveScale` (Wave size): a number from 0.4 to 2.5 in steps of 0.1. Default 1.
- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `contrast` (Contrast): a number from 0.6 to 3 in steps of 0.1. Default 1.1.
- `screens` (Screens): one of 1, 2. Default 1.
- `pointerSwell` (Pointer swell): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HalftoneTide {...rest} pitch={…} waveScale={…} calm={0} className="size-full" />
<HalftoneTide {...rest} calm={0} className="grid place-items-center px-6 py-16">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. Nothing needs the pointer or keyboard. With reduced motion one still picture of the dots is drawn and the pointer does nothing.

## Done when

- The file exports `HalftoneTide` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
