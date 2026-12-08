Build a React animated effect called `WaveLines`: "Wave lines".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/wave-lines.json
```

It writes `components/effects/wave-lines.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A sheet of glowing lines that ripples like cloth seen from the side, crests picked out in a second colour, with a soft dent where the pointer presses.

## How it works

A sheet of glowing horizontal lines, each a slow wave a little out of step with the one above, so the whole sheet ripples like cloth seen from the side. Crests take the second colour, the swell rises and settles on its own, and the pointer presses a soft dent that the lines bend around.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `WaveLines`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WaveLinesProps = {
  /** How many lines are in the sheet. */
  count?: number
  /** Height of the waves, in pixels. */
  amplitude?: number
  /** Length of one wave, in pixels. */
  wavelength?: number
  /** How fast the waves travel: 0 holds them still. */
  speed?: number
  /** Line thickness, in pixels. */
  thickness?: number
  /** Lines sit closer together toward the top: 0 is evenly spaced, 1 is a steep view. */
  perspective?: number
  /** How far the pointer's dent reaches, in pixels. */
  reach?: number
  /** How far the lines bend away from the pointer, in pixels. 0 turns it off. */
  press?: number
  /** Strength of the lines and their glow, 0 to 1. Lower it behind long text. */
  intensity?: number
  /** Fade the lines out toward the top and bottom edges. */
  fade?: boolean
  /** Colour of the lines. Any CSS colour. */
  color?: string
  /** Colour the lines take on the crests of the waves. */
  crestColor?: string
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `WaveLines`: `count = 18`, `amplitude = 16`, `wavelength = 360`, `speed = 1`, `thickness = 1.4`, `perspective = 0.4`, `reach = 150`, `press = 26`, `intensity = 0.85`, `fade = true`, `color = "var(--primary)"`, `crestColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `count` (Lines): a number from 6 to 40 in steps of 1. Default 18.
- `amplitude` (Wave height, px): a number from 0 to 40 in steps of 1. Default 16.
- `wavelength` (Wave length, px): a number from 120 to 900 in steps of 20. Default 360.
- `speed` (Speed): a number from 0 to 3 in steps of 0.1. Default 1.
- `perspective` (Perspective): a number from 0 to 1 in steps of 0.05. Default 0.4.
- `color` (Line colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `crestColor` (Crest colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<WaveLines {...rest} className="size-full" />
<WaveLines {...rest} className="grid place-items-center px-6 py-20 text-center">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. Nothing needs the keyboard. With reduced motion the lines are drawn once, as a still sheet, and do not follow the pointer; without WebGL it shows straight lines drawn in CSS.

## Done when

- The file exports `WaveLines` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
