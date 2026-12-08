Build a React animated effect called `TiltedStepThrough`: "Tilted step-through".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/tilted-step-through.json
```

It writes `components/effects/tilted-step-through.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Steps through a list with one large statement and two tilted cards per step; the cards swing up and out as the next pair swings in from below.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. On each change the cards swing up and out while the next pair swings in from below, and the statement comes into focus. It moves on by itself, waits while you hover or tab into it, and has buttons.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TiltedStepThrough`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TiltedStep = {
  /** The statement, set large. */
  title: string
  /** A line or two under it. */
  body?: string
  /** Your own large and small pictures for this step, in place of the drawn ones. */
  art?: [React.ReactNode, React.ReactNode]
}

export type TiltedStepThroughProps = {
  /** The steps. */
  items?: TiltedStep[]
  /** A short name for the list, shown above the statement and read to screen readers. */
  label?: string
  /** Seconds each step holds before the next. 0 turns the automatic advance off. */
  interval?: number
  /** Seconds one change takes. */
  duration?: number
  /** How strongly the cards lean. 1 is the designed tilt, 0 is upright. */
  tilt?: number
  /** Show "Step 01" above each statement. */
  numbered?: boolean
  /** Main colour of the drawn cards. */
  accent?: string
  /** Second colour: the progress line and the marks on the cards. */
  glow?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `TiltedStepThrough`: `items = DEFAULT_ITEMS`, `label = "How it works"`, `interval = 4`, `duration = 0.9`, `tilt = 1`, `numbered = true`, `accent = "var(--primary)"`, `glow = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `interval` (Hold each step, seconds (0 is off)): a number from 0 to 8 in steps of 0.5. Default 4.
- `duration` (Change, seconds): a number from 0.3 to 1.8 in steps of 0.1. Default 0.9.
- `tilt` (Lean of the cards): a number from 0 to 2 in steps of 0.1. Default 1.
- `numbered` (Step numbers): true or false. Default true.
- `accent` (Card colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `glow` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TiltedStepThrough {...props} items={STEPS} interval={…} label="How Harbor works" />
<TiltedStepThrough {...props} items={STEPS} label="How Harbor works" />
```

## Keyboard and screen readers

Screen readers get every step as an ordered list, and the current step is announced when you change it yourself. Previous and Next are real buttons; the automatic advance waits while the pointer or keyboard focus is inside. With reduced motion nothing advances by itself and a step changes at once, without movement.

## Done when

- The file exports `TiltedStepThrough` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
