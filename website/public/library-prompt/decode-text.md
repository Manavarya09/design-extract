Build a React animated effect called `DecodeText`: "Decode".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/decode-text.json
```

It writes `components/effects/decode-text.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A line that starts as random characters and settles into the real text, one character at a time, without the line shifting.

## How it works

Each character keeps the width of the letter it will become, so the line does not shift while it settles.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `DecodeText`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `muted-foreground`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DecodeTextProps = {
  text?: string
  /** Seconds from the first character settling to the last. */
  duration?: number
  /** How many times a second an unsettled character changes. */
  rate?: number
  /** What the unsettled characters are drawn from. */
  glyphs?: "letters" | "digits" | "symbols" | "blocks"
  /** Where settling starts. */
  from?: "start" | "end" | "centre" | "scattered"
  /** When it runs: as soon as it is on screen, or each time it is pointed at. */
  trigger?: "view" | "hover"
  /** Colour of the characters that have not settled yet. Any CSS colour. */
  color?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

Defaults, when a prop is left out:

- `DecodeText`: `text = "Every booking, confirmed"`, `duration = 1.4`, `rate = 24`, `glyphs = "letters"`, `from = "start"`, `trigger = "view"`, `color = "var(--muted-foreground)"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Every booking, confirmed".
- `duration` (Duration, seconds): a number from 0.4 to 4 in steps of 0.1. Default 1.4.
- `rate` (Changes a second): a number from 6 to 60 in steps of 2. Default 24.
- `glyphs` (Characters): one of "letters", "digits", "symbols", "blocks". Default "letters".
- `from` (Settles from): one of "start", "end", "centre", "scattered". Default "start".
- `trigger` (Runs): one of "view", "hover". Default "view".
- `color` (Unsettled colour): a CSS colour, by default a theme variable. Default "var(--muted-foreground)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DecodeText as="h2" className="relative text-[5.75rem] leading-[1.02] font-pack-display tracking-display text-balance" {...props} key={run} color="var(--ring)" text="Booked. Confirmed. Done." />
<DecodeText as="h2" className="mt-4 text-display font-pack-display tracking-display text-balance" {...props} />
```

## Keyboard and screen readers

Screen readers get the finished text once; the changing characters are hidden from them. With reduced motion the text is shown finished and nothing changes.

## Done when

- The file exports `DecodeText` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
