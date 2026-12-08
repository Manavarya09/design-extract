Build a React interface motion called `TabSwap`: "Tab content swap".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-tab-content.json
```

It writes `components/motion/tab-content.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The panel changes with the tab: new content slides 12px in from the side you moved toward and fades in, while the old content leaves the other way in less time.

## How it works

Tabs whose panel changes with a short slide and fade that follows the direction of travel: choose a tab to the right and the new content comes in from the right while the old leaves to the left, faster. The two panels share one grid cell, so nothing below them moves. The motion is CSS only: @starting-style gives the entrance and "allow-discrete" on display keeps the old panel in the page until it has left; choose again mid-swap and both turn round from where they are. With reduced motion the panel changes at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `TabSwap`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TabSwapItem = { id: string; label: string; content: React.ReactNode }

export type TabSwapProps = {
  tabs: TabSwapItem[]
  /** The chosen tab's id, when you hold the state yourself. */
  value?: string
  /** The tab chosen at the start, when you do not. */
  defaultValue?: string
  onValueChange?: (id: string) => void
  /** Milliseconds the new panel takes to arrive. */
  duration?: number
  /** Milliseconds the old panel takes to leave. Keep it under the arrival. */
  exitDuration?: number
  /** Pixels the panels travel. 8 to 16 reads as a nudge, not a carousel. */
  distance?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The name of the tab list for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `TabSwap`: `duration = 180`, `exitDuration = 100`, `distance = 12`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `label = "Sections"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 50 to 800 in steps of 10. Default 180.
- `exitDuration` (Exit, ms): a number from 0 to 800 in steps of 10. Default 100.
- `distance` (Distance, px): a number from 0 to 32 in steps of 1. Default 12.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 180ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, $distance px to the side. Why: Common practice for a panel inside a page: 8 to 16px in 150 to 200ms, short because tabs are used all day; the curve is Material 3 standard decelerate.
- **Exit**: 100ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 1, in place. Why: The old panel is gone in a little over half the entrance, so the two are never read together.

The same timing, written as CSS, for reference:

```css
/* Set --dir on .panels to 1 when the new tab is to the right, -1 when it is to the left. */
.panels { display: grid; }
.panel {
  grid-area: 1 / 1;
  display: none;
  opacity: 0;
  translate: calc(var(--dir) * -12px) 0;
  transition: opacity 100ms cubic-bezier(0, 0, 0, 1), translate 100ms cubic-bezier(0, 0, 0, 1), display 100ms allow-discrete;
}
.panel[data-state="active"] {
  display: block;
  opacity: 1;
  translate: 0 0;
  transition-duration: 180ms;
}
@starting-style {
  .panel[data-state="active"] { opacity: 0; translate: calc(var(--dir) * 12px) 0; }
}
@media (prefers-reduced-motion: reduce) {
  .panel { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The panel changes at once, with no slide and no fade.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TabSwap {...feel} tabs={TABS} value={tab} onValueChange={setTab} label="Patient record" className="[&>[role=tablist]]:px-2" />
```

## Keyboard and screen readers

The tabs pattern: one tab stop, Left and Right arrows move and choose, Home and End jump to the ends, each tab says whether it is selected and names its panel. Panels not shown are out of the page for everyone.

## Done when

- The file exports `TabSwap` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
