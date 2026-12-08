Build a React interface motion called `ImageReveal`: "Image reveal".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-image-reveal.json
```

It writes `components/motion/image-reveal.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A picture is uncovered by a slow wipe from one edge while it eases back from a larger size. It is covered again faster.

## How it works

A picture is uncovered by a slow wipe while it settles: its frame is cut open from one edge with clip-path, and inside the frame the picture starts enlarged and eases back to its own size over a little longer. The two together read as a shutter opening on something already moving. It is covered again faster, toward the same edge. Nothing changes size in the layout: only clip-path and scale are animated, in CSS transitions, so it can be turned round mid-flight. With reduced motion it fades and nothing is wiped or scaled.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ImageReveal`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ImageRevealProps = {
  /** Whether it is shown. */
  show: boolean
  /** The picture. It should fill the frame. */
  children: React.ReactNode
  /** Milliseconds for the wipe. */
  duration?: number
  /** Milliseconds to cover it again. Keep it under the wipe. */
  exitDuration?: number
  /** The curve of the wipe, as CSS. */
  easing?: string
  /** The size the picture starts at, where 1 is its own size. */
  zoom?: number
  /** The edge the opening starts from. */
  edge?: "bottom" | "top" | "left" | "right"
  /** Give the frame its size here. */
  className?: string
}
```

Defaults, when a prop is left out:

- `ImageReveal`: `duration = 1400`, `exitDuration = 600`, `easing = "cubic-bezier(0.16, 1, 0.3, 1)"`, `zoom = 1.25`, `edge = "bottom"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Wipe, ms): a number from 400 to 3000 in steps of 50. Default 1400.
- `exitDuration` (Cover, ms): a number from 150 to 1500 in steps of 50. Default 600.
- `zoom` (Starts at, times): a number from 1 to 1.6 in steps of 0.01. Default 1.25.
- `edge` (Opens from): one of "bottom", "top", "left", "right". Default "bottom".
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.16, 1, 0.3, 1)".

## The feel, in numbers

It is set off by arriving on the page. Hold to these values; they are the point of the piece.

- **Wipe**: 1400ms with `cubic-bezier(0.16, 1, 0.3, 1)`. Starts from: cut away to one edge; the picture enlarged, settling over 1.3 times as long. Why: Common practice for a first picture on shop and editorial pages: over a second on an exponential ease-out, with the picture still settling as the wipe ends.
- **Cover**: 600ms with `cubic-bezier(0.7, 0, 0.84, 0)`. Starts from: fully shown. Why: Under half the arrival, gathering speed, as leaving should.

The same timing, written as CSS, for reference:

```css
.frame {
  overflow: hidden;
  clip-path: inset(100% 0 0 0); /* opens from the bottom */
  transition: clip-path 600ms cubic-bezier(0.7, 0, 0.84, 0);
}
.frame img {
  scale: 1.25;
  transition: scale 600ms linear;
}
.frame.shown {
  clip-path: inset(0);
  transition: clip-path 1400ms cubic-bezier(0.16, 1, 0.3, 1);
}
.frame.shown img {
  scale: 1;
  transition: scale calc(1400ms * 1.3) cubic-bezier(0.16, 1, 0.3, 1);
}
@media (prefers-reduced-motion: reduce) {
  .frame, .frame.shown { clip-path: none; transition: opacity 150ms linear; }
  .frame { opacity: 0; }
  .frame.shown { opacity: 1; }
  .frame img { scale: 1; transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It plays when it arrives; nothing else on the page moves by itself.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The picture fades in and out in 150ms at its own size. Nothing is wiped or scaled.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ImageReveal {...feel} show={show} className="aspect-[4/5] rounded-card bg-muted">
```

## Keyboard and screen readers

It wraps whatever you give it and adds no role. Give the picture its own alternative text, or none if the text beside it already says what it shows. Nothing takes focus.

## Done when

- The file exports `ImageReveal` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
