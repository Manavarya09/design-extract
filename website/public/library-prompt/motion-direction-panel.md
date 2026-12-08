Build a React interface motion called `DirectionPanel`: "Direction-aware panel".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-direction-panel.json
```

It writes `components/motion/direction-panel.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Content slides 30px in from the side the person moved toward and the old content leaves the other way, faster. The direction comes from comparing the new position with the old.

## How it works

A panel whose content changes with a short slide that follows the way the person moved: go to a later day and the new content comes in from the right while the old leaves to the left; go to an earlier one and they swap sides. The direction is worked out by comparing the new position with the old one, so the caller only says where it is now. It is CSS transitions on translate and opacity, with @starting-style for the arrival: change your mind mid-flight and both panels turn round from where they are. With reduced motion nothing slides and the content changes with a short fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `DirectionPanel`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DirectionPanelProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /** Where the person is now, as a number that grows in the forward direction: a day, a page, a step. */
  index: number
  /** The content for that position. */
  children: React.ReactNode
  /** Milliseconds the new content takes to arrive. */
  duration?: number
  /** Milliseconds the old content takes to leave. Keep it under the arrival. */
  exitDuration?: number
  /** Pixels the content travels. 20 to 40 shows the direction without becoming a carousel. */
  distance?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
}
```

Defaults, when a prop is left out:

- `DirectionPanel`: `duration = 250`, `exitDuration = 170`, `distance = 30`, `easing = "cubic-bezier(0, 0, 0, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 50 to 800 in steps of 10. Default 250.
- `exitDuration` (Exit, ms): a number from 0 to 800 in steps of 10. Default 170.
- `distance` (Distance, px): a number from 0 to 80 in steps of 1. Default 30.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 250ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, $distance px to the side moved toward. Why: Common practice for a panel that changes in place, as in the transition panels of Motion Primitives and the direction-aware tabs of Cult UI: 20 to 40px in about 250ms. The curve is Material 3 standard decelerate.
- **Exit**: 170ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 1, in place. Why: The old content leaves in about two thirds of the arrival, so the two are barely read together.

The same timing, written as CSS, for reference:

```css
/* Set --dir on .panels when the position changes: 1 if the new one is later, -1 if it is earlier. */
.panels { display: grid; }
.panel {
  grid-area: 1 / 1;
  display: none;
  opacity: 0;
  translate: calc(var(--dir) * -30px) 0;
  transition: opacity 170ms cubic-bezier(0, 0, 0, 1), translate 170ms cubic-bezier(0, 0, 0, 1), display 170ms allow-discrete;
}
.panel.is-current {
  display: block;
  opacity: 1;
  translate: 0 0;
  transition-duration: 250ms;
}
@starting-style {
  .panel.is-current { opacity: 0; translate: calc(var(--dir) * 30px) 0; }
}
@media (prefers-reduced-motion: reduce) {
  .panel, .panel.is-current { translate: none; transition-duration: 120ms; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing slides: the content changes with a fade of 120ms or less.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DirectionPanel {...feel} index={day} role="group" aria-label={…}>
```

## Keyboard and screen readers

The buttons that change the day sit outside the panel and keep focus; the date is announced politely when it changes. The content that is leaving is inert and hidden from screen readers.

## Done when

- The file exports `DirectionPanel` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
