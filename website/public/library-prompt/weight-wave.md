Build a React animated effect called `WeightWave`: "Weight wave".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/weight-wave.json
```

It writes `components/effects/weight-wave.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A heading whose letters get heavier and light up near the pointer and ease back after, with a slow swell of weight along the line when nobody is pointing.

## How it works

Letters get heavier, and take a second colour, the nearer they are to the pointer, and ease back when it leaves. Needs a variable font for a smooth change; with a fixed-weight font the letters step between the weights it has. Keeping the line still: every letter is an inline-block whose width is measured once at the heaviest weight and then fixed (in em, so it follows the font size). A letter that gets heavier fills its own box and never pushes its neighbours, so nothing reflows. The cost is that the line is set a little wider than usual and loses kerning between letters, which is why this is for a short heading, not for body text.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `WeightWave`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WeightWaveProps = {
  text?: string
  /** Weight of a letter at rest, 100 to 900. */
  minWeight?: number
  /** Weight of a letter right under the pointer, 100 to 900. */
  maxWeight?: number
  /** How far from the pointer, in px, a letter still gains weight. */
  reach?: number
  /** Whether a swell travels along the line while nobody is pointing. */
  idle?: boolean
  /** Speed of that swell; 1 is about nine letters a second. */
  speed?: number
  /** Extra size of the heaviest letter, as a fraction: 0.1 is ten percent larger. */
  scale?: number
  /** Colour the heavy letters take. Any CSS colour. */
  color?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

Defaults, when a prop is left out:

- `WeightWave`: `text = "Fewer missed appointments"`, `minWeight = 300`, `maxWeight = 800`, `reach = 160`, `idle = true`, `speed = 1`, `scale = 0`, `color = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Fewer missed appointments".
- `minWeight` (Weight at rest): a number from 100 to 500 in steps of 50. Default 300.
- `maxWeight` (Weight under the pointer): a number from 500 to 900 in steps of 50. Default 800.
- `reach` (Pointer reach, px): a number from 60 to 400 in steps of 10. Default 160.
- `idle` (Swell when idle): true or false. Default true.
- `speed` (Swell speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `color` (Colour of heavy letters): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<WeightWave as="h2" className="max-w-[9em] text-[104px] leading-[1.02] tracking-[-0.03em] text-balance" {...rest} />
<WeightWave as="h2" className="mt-4 text-display tracking-display text-balance" {...rest} />
```

## Keyboard and screen readers

Screen readers get the text once; the separate letters are hidden from them. Nothing here needs the keyboard. With reduced motion the heading is plain text at its usual weight and does not follow the pointer.

## Done when

- The file exports `WeightWave` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
