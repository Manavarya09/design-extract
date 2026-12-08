Build a React interface motion called `FadeThrough`: "Fade through".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-fade-through.json
```

It writes `components/motion/fade-through.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

For views with no relation to each other: the old view fades out in 90ms, then the new one fades in over 210ms while it grows from 92% to full size. Nothing slides.

## How it works

For views that have nothing to do with each other, such as the destinations of a navigation bar. Nothing slides, because there is no direction to show: the old view fades out quickly, and only then does the new one fade in while it grows the last few percent to full size. The two are never on screen together. It is CSS transitions on opacity and scale, with @starting-style for the arrival, so choosing the old view again mid-change brings it back from where it is. With reduced motion the views do not change size: one fades out and the other fades in.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `FadeThrough`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FadeThroughProps = Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & {
  /** A name for the view shown now. When it changes, the views swap. */
  viewKey: string
  /** The view shown now. */
  children: React.ReactNode
  /** Milliseconds the new view takes to fade in, once the old one has gone. */
  duration?: number
  /** Milliseconds the old view takes to fade out. Keep it well under the way in. */
  exitDuration?: number
  /** The size the new view grows from, 1 being full size. */
  scale?: number
}
```

Defaults, when a prop is left out:

- `FadeThrough`: `duration = 210`, `exitDuration = 90`, `scale = 0.92`

## Settings

Each of these is a prop, with this range and default:

- `duration` (In, ms): a number from 50 to 800 in steps of 10. Default 210.
- `exitDuration` (Out, ms): a number from 0 to 400 in steps of 10. Default 90.
- `scale` (Grows from): a number from 0.7 to 1 in steps of 0.01. Default 0.92.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **New view**: 210ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, scale $scale. Why: Material 3 fade through: the incoming view fades in over 210ms on standard decelerate, growing from 92%, after the outgoing one has gone.
- **Old view**: 90ms with `cubic-bezier(0.3, 0, 1, 1)`. Starts from: opacity 1. Why: Material 3 fade through: the outgoing view fades out in 90ms on standard accelerate and does not change size.

The same timing, written as CSS, for reference:

```css
.views { display: grid; }
.view {
  grid-area: 1 / 1;
  display: none;
  opacity: 0;
  transition:
    opacity 90ms cubic-bezier(0.3, 0, 1, 1),
    display 90ms allow-discrete;
}
.view.is-current {
  display: block;
  opacity: 1;
  scale: 1;
  transition:
    opacity 210ms cubic-bezier(0, 0, 0, 1) 90ms,
    scale 210ms cubic-bezier(0, 0, 0, 1) 90ms;
}
@starting-style {
  .view.is-current { opacity: 0; scale: 0.92; }
}
@media (prefers-reduced-motion: reduce) {
  .view.is-current { transition-property: opacity; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The views do not change size: the old one fades out and the new one fades in, in under 150ms.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FadeThrough {...feel} viewKey={view} role="tabpanel" id={…} aria-labelledby={…} className="min-h-[13.25rem]">
```

## Keyboard and screen readers

The destinations are tabs: one tab stop, Left and Right arrows move and choose, and each says whether it is selected. The view is the tab panel, named by the chosen tab; the view that is leaving is inert and hidden from screen readers.

## Done when

- The file exports `FadeThrough` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
