Build a React interface motion called `MovingHighlight`: "Moving hover highlight".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-moving-highlight.json
```

It writes `components/motion/moving-highlight.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

One highlight slides between the rows of a navigation list as the pointer crosses them, on a spring. On the first row it fades in where it is; it never flies in.

## How it works

A navigation list with one highlight that slides to whichever row the pointer is over, on a spring: cross three rows quickly and it follows without stopping at each. On the first row it does not fly in from somewhere else; it is placed there and fades in. It fades out when the pointer leaves and follows keyboard focus the same way. The highlight is one layer cut to the row with clip-path, so only clip-path and opacity change. With reduced motion it is on the row at once and keeps its short fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `MovingHighlight`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `muted-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HighlightItem = {
  id: string
  label: string
  /** Something short at the end of the row, such as a count. */
  detail?: string
}

export type MovingHighlightProps = {
  items: HighlightItem[]
  /** The id of the page you are on. */
  value?: string
  onValueChange?: (id: string) => void
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** Milliseconds the highlight takes to fade in and out. */
  duration?: number
  /** Show the highlight on this row (or null for none), whatever the pointer is doing. */
  highlighted?: number | null
  /** The name of the navigation for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `MovingHighlight`: `stiffness = 439`, `damping = 35.6`, `duration = 120`, `label = "Sections"`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 35.6.
- `duration` (Fade, ms): a number from 0 to 500 in steps of 10. Default 120.

## The feel, in numbers

It is set off by pointing at it, and equally by keyboard focus. Hold to these values; they are the point of the piece.

- **Slide**: a spring with stiffness 439 and damping 35.6. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, as stiffness and damping: a spring because the pointer keeps changing its mind and the highlight must turn without stopping.
- **Fade**: 120ms with `ease-out`. Why: Common practice for a hover tint: 100 to 150ms, short enough to read as the row answering.

The same timing, written as CSS, for reference:

```css
/* A script sets --y and --h to the hovered row's offsetTop and offsetHeight.
   The spring is baked into linear(): it has a fixed length and loses its
   speed when the pointer moves on. Use the component for the real thing. */
.menu { position: relative; }
.highlight {
  position: absolute;
  inset: 0 0 auto 0;
  height: var(--h);
  translate: 0 var(--y);
  opacity: 0;
  transition: translate 425ms linear(0, 0.071, 0.222, 0.394, 0.555, 0.689, 0.793, 0.87, 0.924, 0.96, 0.982, 0.995, 1.002, 1.006, 1.006, 1.006, 1.005, 1.004, 1.003, 1.002, 1.001, 1), opacity 120ms ease-out;
}
.menu[data-lit] .highlight { opacity: 1; }
/* On the first row: place it, then fade it in. */
.menu:not([data-lit]) .highlight { transition: opacity 120ms ease-out; }
@media (prefers-reduced-motion: reduce) {
  .highlight { transition: opacity 120ms ease-out; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The highlight is on the row at once, with no travel. It keeps its fade of about a tenth of a second.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MovingHighlight {...feel} items={SECTIONS} value={page} onValueChange={setPage} highlighted={lit} label="Harbor" />
```

## Keyboard and screen readers

A navigation landmark holding a list of buttons; the page you are on is marked as current. Tab moves through the rows and the highlight follows keyboard focus, with a focus ring as well. The highlight is decoration and hidden from screen readers.

## Done when

- The file exports `MovingHighlight` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
