Build a React interface motion called `ScrollGrow`: "Grow to full width".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-scroll-grow.json
```

It writes `components/motion/scroll-grow.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A picture starts as an inset, rounded card and opens out to the full width of the page as it is scrolled to the middle of the screen. Tied to the scroll position, not to a clock.

## How it works

A picture starts as an inset card with rounded corners and opens out to the full width of its column as it is scrolled to the middle of the screen, while the picture inside eases back from a larger size. The frame itself never changes size, so nothing below it moves: clip-path cuts the card out of the full frame and lets go of it as the scroll goes on. It is a CSS scroll-driven animation on the frame's own view timeline, tied to the scroll position, not to a clock. Where the browser has no view timelines, and with reduced motion, the picture is simply shown in full.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ScrollGrow`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ScrollGrowProps = {
  /** The picture. It should fill the frame. */
  children: React.ReactNode
  /** How much of each side is cut away at the start, in percent of the width. */
  inset?: number
  /** The corner radius at the start, in pixels at the default text size. */
  radius?: number
  /** The size the picture starts at, where 1 is its own size. */
  zoom?: number
  /** How the opening follows the scroll, as a CSS easing. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}
```

Defaults, when a prop is left out:

- `ScrollGrow`: `inset = 16`, `radius = 20`, `zoom = 1.2`, `easing = "linear"`

## Settings

Each of these is a prop, with this range and default:

- `inset` (Cut in, %): a number from 0 to 35 in steps of 1. Default 16.
- `radius` (Corners, px): a number from 0 to 48 in steps of 2. Default 20.
- `zoom` (Starts at, times): a number from 1 to 1.6 in steps of 0.02. Default 1.2.
- `easing` (Mapping): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "linear".

## The feel, in numbers

It is set off by scrolling. Hold to these values; they are the point of the piece.

- **Opening against scroll**: tied to the scroll position, not to time, mapped with `linear`. Starts from: cut in from every side with rounded corners, the picture enlarged; fully open by the middle of the screen. Why: Common practice on campaign pages: the opening runs from just after the frame appears until it is centred, linear against the scroll, so it is finished while the picture is the thing being looked at.

The same timing, written as CSS, for reference:

```css
.frame { view-timeline: --frame block; }
.frame .clip { height: 100%; overflow: hidden; }
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .frame .clip, .frame img {
      animation-timing-function: linear;
      animation-fill-mode: both;
      animation-timeline: --frame;
      animation-range: entry 30% cover 55%;
    }
    .frame .clip { animation-name: open; }
    .frame img { animation-name: settle; }
  }
}
@keyframes open {
  from { clip-path: inset(calc(16% * 0.6) 16% round 20px); }
  to { clip-path: inset(0 0 round 0px); }
}
@keyframes settle {
  from { scale: 1.2; }
  to { scale: 1; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The picture is shown in full, at its own size, and nothing opens as the page scrolls.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ScrollGrow {...feel} className="mt-6 h-[26rem] bg-muted">
```

## Keyboard and screen readers

It wraps whatever you give it and adds no role. In the demo the article is a named region with a tab stop, so the keyboard scrolls it. The frame never changes size, so nothing on the page shifts. Nothing takes or moves focus.

## Done when

- The file exports `ScrollGrow` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
