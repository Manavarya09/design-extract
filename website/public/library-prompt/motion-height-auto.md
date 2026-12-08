Build a React interface motion called `HeightAuto`: "Height auto".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-height-auto.json
```

It writes `components/motion/height-auto.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card grows or shrinks to fit new content while the old content fades out and the new fades in. No height is animated: the surface is scaled and the content uncovered.

## How it works

The page takes its new layout at once; the card's surface is a layer of its own that is scaled from the old height to the new one, the content is uncovered by a clip-path that keeps pace with it, and the footer and whatever follows the card travel from their old places with a transform (FLIP). The text itself is never scaled, so it cannot stretch. Change the content again mid-flight and everything carries on from where it is. With reduced motion the card is its new size at once and the content changes with a short fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `HeightAuto`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `card`, `card-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HeightAutoProps = {
  /** A name for what is shown now. When it changes, the content crossfades and the card resizes. */
  contentKey: string
  /** The content that changes. */
  children: React.ReactNode
  /** What stays at the top, whatever the content. */
  header?: React.ReactNode
  /** What stays at the bottom and travels with the edge. */
  footer?: React.ReactNode
  /** Milliseconds the resize takes. The new content fades in over the same time; the old is gone in half of it. */
  duration?: number
  /** The curve, as CSS. An ease-out: the card should start to move at once. */
  easing?: string
  /** The surface: its border, background and corners. */
  surfaceClassName?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `HeightAuto`: `duration = 250`, `easing = "cubic-bezier(0.23, 1, 0.32, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Duration, ms): a number from 80 to 800 in steps of 10. Default 250.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.23, 1, 0.32, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Height**: 250ms with `cubic-bezier(0.23, 1, 0.32, 1)`. Why: Common practice for a container that resizes around new content: 200 to 300ms on an ease-out, short because the content is what was asked for. The default curve is the standard quintic ease-out.
- **New content**: 250ms with `ease-out`. Starts from: opacity 0. Why: The new content fades in over the resize and the old is gone in half that time, so the two are not read together.

The same timing, written as CSS, for reference:

```css
/* In CSS the height itself is animated, which lays the page out every
   frame. interpolate-size lets a transition reach height: auto. */
:root { interpolate-size: allow-keywords; }
.card-body {
  height: auto;
  overflow: clip;
  transition: height 250ms cubic-bezier(0.23, 1, 0.32, 1);
}
.card-body > * { transition: opacity 250ms ease-out; }
@starting-style {
  .card-body > * { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .card-body { transition: none; }
  .card-body > * { transition-duration: 150ms; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The card is its new size at once; the content changes with a fade of 150ms or less.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HeightAuto {...feel} contentKey={…} header={ <div className="flex items-center gap-3 p-4"> <Initials>{visit.initials}</Initials> <div className="min-w-0 flex-1"> <p className="truncate text-sm font-medium">{visit.nam…>
```

## Keyboard and screen readers

The button that changes the content says whether the full summary is shown and keeps focus while the card resizes. The content that is leaving is inert and hidden from screen readers while it fades.

## Done when

- The file exports `HeightAuto` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
