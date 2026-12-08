Build a React interface motion called `ExitFaster`: "Exit faster than enter".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-exit-faster.json
```

It writes `components/motion/exit-faster.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The same panel arrives in 200ms and leaves in 150ms. Arriving is watched, so it gets the time; leaving should not hold anyone up. One control sets the exit's share.

## How it works

A wrapper for anything that comes and goes: a panel, a popover, a banner. Its children arrive in `duration` milliseconds and leave in a share of that, three quarters unless you say. Arriving is watched, so it gets the time; by the time something leaves, the person has already looked away, and a slow exit only holds them up. It is one CSS transition on translate and opacity with two durations, so turning `show` off mid-arrival turns the children round from where they are. With reduced motion nothing travels: the children fade in place in 150ms or less.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ExitFaster`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ExitFasterProps = {
  /** True: the children are in. False: they are away, and hidden. */
  show: boolean
  /** Milliseconds to arrive. */
  duration?: number
  /** The exit as a share of the arrival: 0.75 leaves in three quarters of the time. Keep it at 1 or under. */
  exitShare?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Pixels the children travel as they arrive, downward. */
  distance?: number
  children?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `ExitFaster`: `duration = 200`, `exitShare = 0.75`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `distance = 8`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Arrive, ms): a number from 80 to 800 in steps of 10. Default 200.
- `exitShare` (Exit, share of arrival): a number from 0.3 to 1 in steps of 0.05. Default 0.75.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `distance` (Travels, px): a number from 0 to 32 in steps of 1. Default 8.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Arrive**: 200ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, $distance pixels higher. Why: 200ms in and 150ms out is the shadcn/ui dialog's pair, and Material's dialogs also take longer in than out. Common practice puts the exit at 60 to 75% of the entrance.

The same timing, written as CSS, for reference:

```css
.panel {
  --in: 200ms;
  --out: calc(var(--in) * 0.75);
  transition:
    translate var(--in) cubic-bezier(0, 0, 0, 1),
    opacity var(--in) cubic-bezier(0, 0, 0, 1);
}
.panel[data-state="away"] {
  opacity: 0;
  translate: 0 -8px;
  transition-duration: var(--out);
}
@media (prefers-reduced-motion: reduce) {
  .panel[data-state] {
    translate: none;
    transition: opacity 150ms linear;
  }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing travels: the panel fades in and out where it rests, in 150ms or less.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ExitFaster {...feel} show={open}>
```

## Keyboard and screen readers

The button says whether the panel is expanded and keeps focus while it moves. The panel is a real list, hidden from the keyboard and from screen readers while it is away.

## Done when

- The file exports `ExitFaster` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
