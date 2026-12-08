Build a React interface motion called `EaseInOut`: "Ease in-out".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-ease-in-out.json
```

It writes `components/motion/ease-in-out.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The curve for things that move across the screen and stay: it eases away, crosses, and eases to a stop. Shown on a marker and on a visit card changing column.

## How it works

A wrapper for things that move across the screen and stay: a card changing column, a block changing slot. Its children sit `at` steps of `distance` from where the layout put them, and travel to a new `at` on a curve that eases away, moves, and eases to a stop, so the eye can follow them from one resting place to the other. It is one CSS transition on translate, so a new `at` mid-flight turns the children toward it from where they are. With reduced motion they are at the new place at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `EaseInOut`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type EaseInOutProps = {
  /** Where the children are, in steps of `distance`. 0 is where the layout put them. */
  at?: number
  /** One step: pixels, or any CSS length. */
  distance?: number | string
  /** The direction of travel. */
  axis?: "x" | "y"
  /** Milliseconds for the move. 200 to 300 suits a move within the page. */
  duration?: number
  /** The curve, as CSS. It should ease at both ends. */
  easing?: string
  children?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `EaseInOut`: `at = 0`, `distance = 120`, `axis = "x"`, `duration = 300`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Duration, ms): a number from 80 to 1000 in steps of 10. Default 300.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Move**: 300ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Material 3 standard curve at 300ms, one of Material's medium durations; 200 to 300ms is the usual range for a move within the page.

The same timing, written as CSS, for reference:

```css
/* Set --at to the place it should be: 0, 1, 2 and so on. */
.moves {
  --step: 12rem;
  translate: calc(var(--step) * var(--at, 0)) 0;
  transition: translate 300ms cubic-bezier(0.2, 0, 0, 1);
}
@media (prefers-reduced-motion: reduce) {
  .moves { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing travels: the card and the marker are at their new places at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<EaseInOut {...feel} at={…} distance="calc(100cqw - 100% - 10px)" className="absolute top-[5px] left-[5px] size-7 rounded-full bg-primary" />
<EaseInOut {...feel} at={…} distance="calc(100% + 30px)" className="relative z-10 -m-px flex h-14 items-center gap-2.5 rounded-button border border-border bg-background px-2.5 shadow-sm">
```

## Keyboard and screen readers

The motion is decoration. The button is a real button and keeps focus while the card moves, and a polite status line says where the patient is now.

## Done when

- The file exports `EaseInOut` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
