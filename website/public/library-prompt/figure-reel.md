Build a React animated effect called `FigureReel`: "Figure reel".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/figure-reel.json
```

It writes `components/effects/figure-reel.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A looping film of line drawings that ink themselves in stroke by stroke, timed by a bar of segments, beside the paragraphs they explain.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. Each drawing is inked in stroke by stroke when its turn comes, a bar of segments under the screen fills to time it, and pointing at a paragraph, or pressing a segment, jumps to its drawing.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `FigureReel`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `card`, `primary`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FigureReelFrame = {
  /** A word or two, shown in bold under the screen and at the head of its paragraph. */
  title: string
  /** One line under the screen saying what the drawing shows. */
  caption?: string
  /** The paragraph this drawing goes with. */
  body?: React.ReactNode
  /** SVG shapes, drawn in the reel's viewBox with stroke only. Mark a solid dot with data-fill. */
  art: React.ReactNode
}

export type FigureReelProps = {
  /** The drawings, in order. */
  frames?: FigureReelFrame[]
  /** Seconds each drawing stays up. */
  duration?: number
  /** Seconds the pen takes to ink a drawing in. */
  draw?: number
  /** Move on by itself. */
  autoplay?: boolean
  /** Show the paragraphs beside the screen. */
  showText?: boolean
  /** Colour of the lines. Any CSS colour. */
  color?: string
  /** First highlight colour in the stock drawings, and the start of the progress fill. */
  accent?: string
  /** Second highlight colour, and the end of the progress fill. */
  accentTo?: string
  /** The box every drawing is made in. */
  viewBox?: string
  /** The accessible name of the reel. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `FigureReel`: `frames = DEFAULT_FRAMES`, `duration = 5`, `draw = 1.1`, `autoplay = true`, `showText = true`, `color = "var(--foreground)"`, `accent = "var(--primary)"`, `accentTo = "var(--ring)"`, `viewBox = "0 0 480 210"`, `label = "How it works"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Time on each drawing, seconds): a number from 2 to 10 in steps of 0.5. Default 5.
- `draw` (Inking time, seconds): a number from 0.3 to 3 in steps of 0.1. Default 1.1.
- `autoplay` (Play by itself): true or false. Default true.
- `showText` (Paragraphs): true or false. Default true.
- `color` (Line colour): a CSS colour, by default a theme variable. Default "var(--foreground)".
- `accent` (First highlight): a CSS colour, by default a theme variable. Default "var(--primary)".
- `accentTo` (Second highlight): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FigureReel {...rest} showText={false} label="How Harbor works" />
<FigureReel {...rest} label="How Harbor works" />
```

## Keyboard and screen readers

The screen is one image named by the current title and caption; each segment is a button that jumps to a drawing, and Pause is a button. The paragraphs are ordinary text. With reduced motion the drawings are shown complete and it does not move on by itself.

## Done when

- The file exports `FigureReel` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
