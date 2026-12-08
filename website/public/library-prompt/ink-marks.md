Build a React animated effect called `InkMarks`: "Ink marks".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/ink-marks.json
```

It writes `components/effects/ink-marks.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Draws pen marks round a headline one stroke at a time (a ring, a squiggle underline, an arrow, sparkles, an asterisk), each bent by a noise filter so it pools and skips like real ink.

## How it works

Written for this library by the designlang author; no third-party code. designlang effects: Ink marks. Reworked from one of our own sites. A headline with small pen marks drawn round it, one stroke after another: a ring round a word, a squiggle under a phrase, an arrow pointing at the ring, short lines flicking off it, and sparkles, an asterisk and a plus in the margins. Every mark is a path made here in code. The strokes pass through a noise filter that bends them, lets the ink pool where strokes meet and leaves small dry gaps, and a thinner second pass sits a little off the first, so the marks read as ink from a pen and not as vector lines.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `InkMarks`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type InkMarksProps = {
  /** The headline. */
  text?: string
  /** Words in the headline to draw a ring round. Leave empty for no ring. */
  circled?: string
  /** Words in the headline to draw a squiggle under. Leave empty for none. */
  underlined?: string
  /** Draw the small marks too: sparkles, an asterisk, a plus and the lines flicking off the ring. */
  scatter?: boolean
  /** Draw an arrow pointing at the marked words. */
  arrow?: boolean
  /** Colour of the ink. Any CSS colour. */
  color?: string
  /** Colour the sparkles are filled with. Any CSS colour. */
  accent?: string
  /** Width of the pen, in px at a 56px headline; it scales with the type. */
  thickness?: number
  /** How far the ink strays from a clean line. 0 is a clean vector stroke. */
  roughness?: number
  /** Seconds the whole drawing takes. */
  duration?: number
  /** Draw it again after a pause. Off, it draws once and stays. */
  loop?: boolean
  /** Changes the wobble of the hand; give two headlines different numbers. */
  seed?: number
  /** The element the headline is. */
  as?: "h1" | "h2" | "h3" | "p"
  /** Type and spacing for the headline. The marks take their size from its font size. */
  className?: string
}
```

Defaults, when a prop is left out:

- `InkMarks`: `text = "The whole week, booked in one sitting"`, `circled = "one sitting"`, `underlined = "whole week"`, `scatter = true`, `arrow = true`, `color = "var(--foreground)"`, `accent = "var(--primary)"`, `thickness = 3`, `roughness = 3`, `duration = 3.2`, `loop = false`, `seed = 4`, `as = "h2"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Headline): text. Default "The whole week, booked in one sitting".
- `circled` (Words to ring): text. Default "one sitting".
- `underlined` (Words to underline): text. Default "whole week".
- `scatter` (Sparkles, asterisk and plus): true or false. Default true.
- `arrow` (Arrow): true or false. Default true.
- `roughness` (Ink roughness): a number from 0 to 8 in steps of 0.5. Default 3.
- `thickness` (Pen width): a number from 1.5 to 6 in steps of 0.5. Default 3.
- `duration` (Drawing time, seconds): a number from 0.8 to 6 in steps of 0.2. Default 3.2.
- `loop` (Draw again after a pause): true or false. Default false.
- `color` (Ink colour): a CSS colour, by default a theme variable. Default "var(--foreground)".
- `accent` (Sparkle fill): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<InkMarks {...props} className="max-w-[46rem] text-[4.25rem] leading-[1.05] font-pack-display tracking-display" />
<InkMarks {...props} as="h2" className="mt-1 max-w-[50rem] text-[clamp(2.1rem,7.2vw,4.5rem)] leading-[1.06] font-pack-display tracking-display" />
```

## Keyboard and screen readers

The headline is ordinary text in a real heading and reads as one sentence; every mark is decoration, hidden from screen readers. Nothing here takes focus, so there is nothing to reach with the keyboard. The pen waits until the headline is on screen and stops while it is off screen or the tab is hidden. With reduced motion every mark is shown already drawn and nothing moves.

## Done when

- The file exports `InkMarks` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
