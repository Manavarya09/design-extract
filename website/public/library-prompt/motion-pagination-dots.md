Build a React interface motion called `PageDots`: "Pagination dots".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-pagination-dots.json
```

It writes `components/motion/pagination-dots.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The marker among the page dots stretches toward the next page and draws its tail in behind it, while the dot it lands on slides under it. Two springs, one for each end.

## How it works

The pill's two edges ride two springs: the edge in front is the stiffer, so it leaves first and arrives first, and the softer one behind it catches up. The dot it lands on slides under it to make room. Change page again mid-move and both edges turn from where they are. The pill is one layer cut to shape with clip-path and the dots move with translate, so the row never changes size. With reduced motion the pill and the dots are in their new places at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `PageDots`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PageDotsProps = {
  /** How many pages there are. */
  count: number
  /** The current page, counted from 0. */
  value: number
  onValueChange?: (page: number) => void
  /** Stiffness of the spring on the pill's leading edge. */
  stiffness?: number
  /** Damping of the spring on the pill's leading edge. */
  damping?: number
  /** How stiff the trailing edge is, as a share of the leading one. 1 does not stretch; lower stretches further. */
  trail?: number
  /** The name of the group for screen readers. */
  label?: string
  /** What each dot is called. */
  itemLabel?: (page: number, count: number) => string
  className?: string
}
```

Defaults, when a prop is left out:

- `PageDots`: `stiffness = 1400`, `damping = 67.3`, `trail = 0.4`, `label = "Pages"`, `itemLabel = (page, of) => `Page ${page + 1} of ${of}``

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 2000 in steps of 1. Default 1400.
- `damping` (Damping): a number from 4 to 100 in steps of 0.1. Default 67.3.
- `trail` (Tail stiffness, share): a number from 0.1 to 1 in steps of 0.05. Default 0.4.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Leading edge**: a spring with stiffness 1400 and damping 67.3. Why: Material 3's fast spatial spring, the one for small components (1400, ratio 0.9). The trailing edge is the same spring made softer, which is what makes the stretch; the idea is the iOS page control.
- **Dots make room**: 250ms with `ease-out`. Why: Common practice for page dots: 250ms ease-out, a marker 18px long among dots of 6px.

The same timing, written as CSS, for reference:

```css
/* CSS moves the marker but cannot give its two ends different springs,
   so this one does not stretch; use the component for that.
   Set --page on .dots to the current page, from 0, and data-after on the dots after it. */
.dots { position: relative; height: 6px; }
.dots .dot { position: absolute; width: 6px; height: 6px; border-radius: 3px; transition: translate 250ms ease-out; }
.dots .dot[data-after] { translate: 12px 0; }
.dots .marker {
  position: absolute; left: 0; width: 18px; height: 6px; border-radius: 3px;
  translate: calc(var(--page) * 12px) 0;
  transition: translate 225ms linear(0, 0.162, 0.433, 0.662, 0.818, 0.911, 0.961, 0.986, 0.997, 1.001, 1.002, 1.001, 1);
}
@media (prefers-reduced-motion: reduce) {
  .dots .dot, .dots .marker { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The marker and the dots are in their new places at once, with no stretch.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PageDots {...feel} count={count} value={page} onValueChange={setPage} label="Visits today" itemLabel={…} />
```

## Keyboard and screen readers

A named group of buttons, one for each page, each saying which page it is and whether it is the current one. Every dot has a place to press larger than itself. The marker is decoration and hidden from screen readers.

## Done when

- The file exports `PageDots` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
