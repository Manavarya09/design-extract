Build a React interface motion called `ScrollEdgeFade`: "Scroll edge fade".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-scroll-edge-fade.json
```

It writes `components/motion/scroll-edge-fade.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A scrolling list fades out at whichever edge has more beyond it: no fade at the top until it is scrolled, none at the bottom once the end is reached.

## How it works

Each fade is a strip stuck to its edge, a gradient from the panel's own colour to clear, and only its opacity changes. Where the browser has CSS scroll-driven animations each strip is a keyframe animation on the panel's scroll timeline, ranged over the first or last few pixels of the scroll, and no script runs while scrolling. Elsewhere the same keyframes are held paused, through the kit, and set from the scroll position. A panel with nothing to scroll shows no fade. It is tied to the scroll, not to a clock, so slow motion does not apply. Reduced motion gets the same thing: it is a fade, and nothing travels.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ScrollEdgeFade`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ScrollEdgeFadeProps = {
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** The height of each fade, in pixels. */
  size?: number
  /** Pixels of scroll over which a fade comes or goes. */
  distance?: number
  /** The gradient's solid end, as a class: the colour of whatever the panel sits on. */
  tone?: string
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}
```

Defaults, when a prop is left out:

- `ScrollEdgeFade`: `size = 32`, `distance = 16`, `tone = "from-background"`

## Settings

Each of these is a prop, with this range and default:

- `distance` (Arrives over, px): a number from 1 to 96 in steps of 1. Default 16.
- `size` (Fade height, px): a number from 8 to 96 in steps of 4. Default 32.

## The feel, in numbers

It is set off by scrolling. Hold to these values; they are the point of the piece.

- **Opacity against scroll**: 16ms with `linear`. Starts from: opacity 0 at the very top or very end. Why: Common practice: a fade that arrives over the first 8 to 16px of scroll, the same stretch a sticky bar's shadow takes, so it is there by the time a row is cut. It is tied to the scroll, so the length shown here is pixels scrolled, not milliseconds.

The same timing, written as CSS, for reference:

```css
.fade-top, .fade-bottom {
  position: sticky;
  height: 32px;
  pointer-events: none;
  opacity: 0;
  animation: linear both;
  animation-timeline: scroll(nearest block);
}
.fade-top {
  top: 0;
  margin-bottom: -32px;
  background: linear-gradient(var(--card), transparent);
  animation-name: fade-in;
  animation-range: 0px 16px;
}
.fade-bottom {
  bottom: 0;
  margin-top: -32px;
  background: linear-gradient(transparent, var(--card));
  animation-name: fade-out;
  animation-range: calc(100% - 16px) 100%;
}
@keyframes fade-in { from { opacity: 0; } to { opacity: 1; } }
@keyframes fade-out { from { opacity: 1; } to { opacity: 0; } }
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The same: each fade is a change of opacity tied to the person's own scroll, and nothing travels.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ScrollEdgeFade {...feel} scrollRef={panel} label="Waiting list" tone="from-card" className="h-60">
```

## Keyboard and screen readers

The panel is a named region with a tab stop, so the keyboard scrolls it. The fades are decoration, hidden from screen readers, and let clicks through to the rows under them. Nothing takes or moves focus.

## Done when

- The file exports `ScrollEdgeFade` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
