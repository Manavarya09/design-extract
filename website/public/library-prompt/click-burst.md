Build a React animated effect called `ClickBurst`: "Click burst".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/click-burst.json
```

It writes `components/effects/click-burst.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A wrapper that throws a short burst of lines, dots, rings or tumbling squares from wherever you click inside it.

## How it works

Pressing Enter or Space on a focused control bursts from its centre. All of it is drawn on one canvas over the wrapper, which only runs while a burst is in the air. Bursts are clipped to the wrapper, so give it some room.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ClickBurst`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ClickBurstHandle = {
  /** A burst at a point in the window (clientX, clientY); the centre of the wrapper when left out. */
  burst: (clientX?: number, clientY?: number) => void
  /** A burst that starts at the edges of an element and flies outward from it. */
  burstAround: (element: Element) => void
}

export type ClickBurstProps = {
  /** What is thrown. */
  shape?: "lines" | "dots" | "rings" | "squares"
  /** How many pieces in one burst. */
  count?: number
  /** How far they travel, in pixels. */
  distance?: number
  /** Size of a piece, in pixels. */
  size?: number
  /** Seconds a burst lasts. */
  duration?: number
  /** Pull downward on dots and squares: 0 is none. */
  gravity?: number
  /** Colour of half the pieces. Any CSS colour. */
  color?: string
  /** Colour of the other half. Squares add the text colour as a third. */
  accent?: string
  /** A handle with burst(), for firing one without a click. */
  ref?: React.Ref<ClickBurstHandle>
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `ClickBurst`: `shape = "lines"`, `count = 14`, `distance = 90`, `size = 6`, `duration = 0.8`, `gravity = 0.6`, `color = "var(--primary)"`, `accent = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `shape` (Shape): one of "lines", "dots", "rings", "squares". Default "lines".
- `count` (Pieces): a number from 4 to 40 in steps of 1. Default 14.
- `distance` (Distance, px): a number from 30 to 220 in steps of 5. Default 90.
- `duration` (Duration, seconds): a number from 0.3 to 2 in steps of 0.1. Default 0.8.
- `gravity` (Gravity): a number from 0 to 2 in steps of 0.1. Default 0.6.
- `color` (Colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `accent` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ClickBurst {...props} ref={handle} count={…} distance={…} size={…} className="grid h-[630px] place-items-center" >
<ClickBurst {...props} ref={handle} className="grid place-items-center px-6 py-16 text-center">
```

## Keyboard and screen readers

The burst is drawn on one canvas hidden from screen readers, and it never takes a click away from what is underneath. Pressing Enter or Space on a focused control bursts from its centre. With reduced motion there is no burst; the controls work as before.

## Done when

- The file exports `ClickBurst` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
