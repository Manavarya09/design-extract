Build a React animated effect called `LoadingCount`: "Loading count".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/loading-count.json
```

It writes `components/effects/loading-count.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A page opener: huge rolling numerals count unevenly from 0 to 100, then the screen lifts away as a curved curtain and the page rises into place.

## How it works

A page opener that stays inside its own box. Large rolling numerals count from 0 to 100 at an uneven pace, a thin line fills beneath them, then the screen lifts away as a curtain with a curved lower edge and whatever is inside rises into place. With reduced motion there is no opener.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `LoadingCount`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LoadingCountProps = {
  /** Seconds the count takes to go from 0 to 100. */
  duration?: number
  /** Colour of the curtain. Any CSS colour. */
  curtainColor?: string
  /** Colour of the numerals, label and line. "auto" pairs the theme's own ink with an accent, text or panel curtain. */
  inkColor?: string
  /** Colour of the second sheet that trails the curtain as it lifts. */
  trailColor?: string
  /** Where the numerals sit. */
  position?: "corner" | "centre"
  /** How deep the curve of the lifting edge is, as a share of the height, from 0 to 1. */
  curve?: number
  /** The small line of text beside the count. */
  label?: string
  /** Close the curtain and play again after a pause, for a preview. */
  loop?: boolean
  /** Called each time the curtain has gone. */
  onDone?: () => void
  className?: string
  /** The page underneath. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `LoadingCount`: `duration = 2.6`, `curtainColor = "var(--primary)"`, `inkColor = "auto"`, `trailColor = "var(--ring)"`, `position = "corner"`, `curve = 0.3`, `label = "Loading the studio"`, `loop = false`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Count, seconds): a number from 0.8 to 6 in steps of 0.2. Default 2.6.
- `position` (Numerals): one of "corner", "centre". Default "corner".
- `curve` (Curve of the edge): a number from 0 to 0.6 in steps of 0.02. Default 0.3.
- `curtainColor` (Curtain colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `trailColor` (Second sheet): a CSS colour, by default a theme variable. Default "var(--ring)".
- `label` (Label): text. Default "Loading the studio".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LoadingCount {...rest} loop className="h-screen">
<LoadingCount key={…} {...rest} className="min-h-[36rem]">
```

## Keyboard and screen readers

The opener is hidden from screen readers and the page underneath is in the document from the start; it cannot be focused until the curtain lifts. With reduced motion there is no opener at all: the page is shown at once and onDone is called straight away.

## Done when

- The file exports `LoadingCount` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
