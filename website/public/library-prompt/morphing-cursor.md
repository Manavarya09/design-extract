Build a React animated effect called `MorphingCursor`: "Morphing cursor".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/morphing-cursor.json
```

It writes `components/effects/morphing-cursor.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A dot and trailing ring replace the pointer inside an area; over marked elements the ring grows into a labelled disc or snaps round the element's box.

## How it works

Inside its area the pointer becomes a dot with a ring that trails it on a spring. Over an element with data-cursor-label the ring grows into a disc carrying that word; over data-cursor="hug" it snaps round the element's own box, corners included. Off for touch, keyboard and reduced motion.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `MorphingCursor`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MorphingCursorProps = {
  /** Width of the ring at rest, in pixels. */
  size?: number
  /** How far the ring trails the pointer: roughly the seconds it takes to catch up. */
  lag?: number
  /** Colour of the dot, the ring and the labelled disc. Any CSS colour. */
  color?: string
  /** Colour of the word on the labelled disc. Left out, it is the page or text colour, whichever reads better. */
  labelColor?: string
  /** "difference" makes the cursor invert whatever is under it. */
  blend?: "normal" | "difference"
  /** Width of the labelled disc, in pixels. */
  labelSize?: number
  /** While no real pointer is inside, a ghost pointer visits each marked element in turn. */
  tour?: boolean
  className?: string
  /** The area the cursor lives in. Mark elements with data-cursor-label="View" or data-cursor="hug". */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `MorphingCursor`: `size = 38`, `lag = 0.12`, `color = "var(--ring)"`, `blend = "normal"`, `labelSize = 96`, `tour = false`

## Settings

Each of these is a prop, with this range and default:

- `blend` (Blend): one of "normal", "difference". Default "normal".
- `color` (Colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `lag` (Ring lag, seconds): a number from 0.04 to 0.4 in steps of 0.02. Default 0.12.
- `size` (Ring size, px): a number from 20 to 72 in steps of 2. Default 38.
- `labelSize` (Labelled disc, px): a number from 64 to 150 in steps of 2. Default 96.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MorphingCursor {...props} tour size={…} labelSize={…} className="grid place-items-center p-10">
<MorphingCursor {...props} tour className="grid place-items-center px-6 py-14">
```

## Keyboard and screen readers

The cursor is decoration and hidden from screen readers; links and buttons under it stay ordinary, focusable controls with their own focus ring. It never shows for touch, it steps aside when a key is pressed, and the system cursor is only hidden while a mouse is inside. With reduced motion it is switched off and the normal cursor stays.

## Done when

- The file exports `MorphingCursor` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
