Build a React animated effect called `SignatureLoader`: "Signature loader".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/signature-loader.json
```

It writes `components/effects/signature-loader.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A loading screen that signs its name: one pen stroke draws the mark with a lit tip, the name is typed under it and a hairline fills.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. One pen stroke draws the mark with a lit tip running ahead of it, the name is typed underneath, a rule opens from the middle and a hairline fills as the work gets done. When the mark is finished the light keeps travelling round it.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `SignatureLoader`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `muted-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SignatureLoaderProps = {
  /** The name typed under the mark. */
  label?: string
  /** The mark, as SVG path data with absolute M commands. Each pen-down is drawn in turn. */
  path?: string
  /** The box the path was drawn in. */
  viewBox?: string
  /** Seconds the pen takes to draw the mark. */
  duration?: number
  /** Stroke width, in the path's own units. */
  thickness?: number
  /** Start again after a pause, for as long as it is on screen. */
  loop?: boolean
  /** Show the rule and the hairline under the name. */
  showProgress?: boolean
  /** 0 to 100. Leave it out and the hairline fills by itself. */
  progress?: number
  /** Colour of the stroke. Any CSS colour. */
  color?: string
  /** Colour of the lit tip and the caret. */
  accent?: string
  /** Colour the hairline starts in as it fills. */
  glow?: string
  /** Shows a quiet button under the bar and is called when it is pressed. */
  onSkip?: () => void
  /** The words on that button. */
  skipLabel?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SignatureLoader`: `label = "Harbor"`, `path = DEFAULT_MARK`, `viewBox = "0 0 200 100"`, `duration = 2.2`, `thickness = 3`, `loop = true`, `showProgress = true`, `color = "var(--foreground)"`, `accent = "var(--ring)"`, `glow = "var(--primary)"`, `skipLabel = "Skip"`

## Settings

Each of these is a prop, with this range and default:

- `label` (Name): text. Default "Harbor".
- `duration` (Drawing time, seconds): a number from 0.8 to 5 in steps of 0.1. Default 2.2.
- `thickness` (Stroke width): a number from 1 to 7 in steps of 0.5. Default 3.
- `loop` (Repeat): true or false. Default true.
- `showProgress` (Progress bar): true or false. Default true.
- `color` (Stroke colour): a CSS colour, by default a theme variable. Default "var(--foreground)".
- `accent` (Tip colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SignatureLoader {...rest} />
<SignatureLoader {...rest} className="w-64" />
```

## Keyboard and screen readers

It is a status region that reads as the name and the word loading; the drawing and the typed letters are hidden from screen readers. The optional skip control is a real button. With reduced motion the finished mark, name and bar are shown and nothing moves.

## Done when

- The file exports `SignatureLoader` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
