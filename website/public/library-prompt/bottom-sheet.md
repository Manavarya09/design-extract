Build a React animated effect called `BottomSheet`: "Bottom sheet".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/bottom-sheet.json
```

It writes `components/effects/bottom-sheet.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A sheet that rises from the bottom, follows a drag on its handle and closes on distance or a quick flick; where there is room it is a centred dialog.

## How it works

Written for this library by the designlang author; no third-party code. designlang effects: Bottom sheet. Reworked from one of our own apps. A panel that rises from the bottom edge over a softened page. Its handle follows a drag, and letting go far enough down, or with a quick flick, closes it; otherwise it settles back. Either way it is a real dialog: focus moves in, Tab stays in, Escape closes, the page behind is inert, and focus goes back to where it was. Only translate, scale and opacity move.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `BottomSheet`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BottomSheetProps = {
  /** Whether the sheet is showing. */
  open: boolean
  /** Asked for by Escape, the backdrop, the handle and a drag or flick down. */
  onClose: () => void
  /** Accessible name of the dialog. */
  label?: string
  /** A sheet from the bottom, a centred dialog, or a dialog only where there is room. */
  mode?: "auto" | "sheet" | "dialog"
  /** In "auto", the width in pixels from which it is a dialog. */
  dialogAt?: number
  /** "auto" fits the content; up to 1 is a share of the space, above 1 is pixels. */
  height?: "auto" | number
  /** Corner radius, in pixels. */
  radius?: number
  /** Show the handle at the top of the sheet. It is also the thing to drag. */
  handle?: boolean
  /** Escape, the backdrop, the handle and dragging may close it. */
  dismissible?: boolean
  /** How far down the sheet must be dragged to close, in pixels. */
  closeDistance?: number
  /** A flick down faster than this closes it whatever the distance, in pixels a second. */
  closeSpeed?: number
  /** Seconds the rise and the fall take. */
  duration?: number
  /** How much the page behind is veiled, 0 to 1. */
  dim?: number
  /** Fill the nearest positioned ancestor instead of the window. */
  contained?: boolean
  /** Move focus into the sheet when it opens, and back when it closes. */
  autoFocus?: boolean
  /** Extra classes for the panel. */
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `BottomSheet`: `label = "Sheet"`, `mode = "auto"`, `dialogAt = 768`, `height = "auto"`, `radius = 28`, `handle = true`, `dismissible = true`, `closeDistance = 110`, `closeSpeed = 650`, `duration = 0.45`, `dim = 0.5`, `contained = false`, `autoFocus = true`

## Settings

Each of these is a prop, with this range and default:

- `mode` (Shows as): one of "auto", "sheet", "dialog". Default "auto".
- `closeDistance` (Drag needed to close, px): a number from 40 to 240 in steps of 10. Default 110.
- `closeSpeed` (Flick that closes, px a second): a number from 200 to 1500 in steps of 50. Default 650.
- `duration` (Rise, seconds): a number from 0.2 to 0.9 in steps of 0.05. Default 0.45.
- `radius` (Corner radius, px): a number from 0 to 40 in steps of 2. Default 28.
- `dim` (Veil over the page): a number from 0 to 0.9 in steps of 0.05. Default 0.5.
- `handle` (Handle): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BottomSheet {...props} open={open} onClose={…} label="Choose a time" contained autoFocus={…}>
```

## Keyboard and screen readers

It is a labelled modal dialog: focus moves into it, Tab stays inside, Escape closes it, everything behind is inert and focus returns to what opened it. The handle is a Close button, and the dialog form has a Close button too, so nothing depends on dragging. With reduced motion it appears and leaves at once and does not follow the pointer; a drag past the distance still closes it.

## Done when

- The file exports `BottomSheet` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
