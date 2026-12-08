Build a React interface motion called `ScrollProgress`: "Scroll progress bar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-scroll-progress.json
```

It writes `components/motion/scroll-progress.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A thin bar along the top of an article panel grows from left to right as the text is scrolled, and is full at the end. It is tied to the scroll position, not to a clock.

## How it works

A scrolling panel with a thin bar across its top that is as long as the share of the text already scrolled past. Where the browser has CSS scroll-driven animations the bar is one keyframe animation whose timeline is the panel's scroll, so it runs off the main thread and no script runs while scrolling. Elsewhere the same keyframes are held paused, through the kit, and set to the scroll position on each scroll event. Only scale is animated. The bar is tied to the scroll, not to a clock: it has no duration and slow motion does not apply to it. With reduced motion it stays, since it moves only as the person scrolls, but always in a straight line: an eased mapping would make it surge ahead of the scroll.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ScrollProgress`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ScrollProgressProps = {
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** How the bar's length follows the scroll, as a CSS easing. Linear is the honest one. */
  easing?: string
  /** The bar's thickness in pixels. */
  thickness?: number
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}
```

Defaults, when a prop is left out:

- `ScrollProgress`: `easing = "linear"`, `thickness = 3`

## Settings

Each of these is a prop, with this range and default:

- `easing` (Mapping): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "linear".
- `thickness` (Thickness, px): a number from 1 to 8 in steps of 1. Default 3.

## The feel, in numbers

It is set off by scrolling. Hold to these values; they are the point of the piece.

- **Length against scroll**: tied to the scroll position, not to time, mapped with `linear`. Starts from: scale 0 at the top, 1 at the end. Why: Common practice: linear, so half the text read is half a bar. It is a CSS scroll-driven animation, so the length shown here stands for the whole scroll, top to bottom, not for a time.

The same timing, written as CSS, for reference:

```css
.panel { overflow-y: auto; }
.bar {
  position: sticky;
  top: 0;
  height: 3px;
  transform-origin: left;
  scale: 0 1;
}
@supports (animation-timeline: scroll()) {
  .bar {
    animation: grow linear both;
    animation-timeline: scroll(nearest block);
  }
}
@keyframes grow { to { scale: 1 1; } }
@media (prefers-reduced-motion: reduce) {
  .bar { animation-timing-function: linear; }
}
/* Without scroll timelines, set scale from scrollTop on the scroll event. */
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The bar stays, since it moves only as far and as fast as the person scrolls, but its length always follows the scroll in a straight line, whatever mapping is set.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ScrollProgress {...feel} scrollRef={panel} label="After a filling" className="h-64">
```

## Keyboard and screen readers

The panel is a named region with a tab stop, so the arrow keys, Page Down, Space and End scroll it. The bar repeats what the scroll position already says, so it is hidden from screen readers. Nothing takes or moves focus.

## Done when

- The file exports `ScrollProgress` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
