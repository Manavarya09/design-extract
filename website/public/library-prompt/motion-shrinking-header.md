Build a React interface motion called `ShrinkingHeader`: "Shrinking header".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A panel's tall header condenses to a short bar over the first 96px of scroll: the title shrinks into the top row, its second line fades, the bottom edge rises.

## How it works

A scrolling panel whose tall header condenses into a short bar over the first stretch of scroll: the title shrinks and rises into the top row, the line under it fades, and the header's bottom edge comes up. Nothing changes size in the layout. The header keeps its tall box and stays stuck to the top; its backing plate is slid up behind the panel's edge, and the title is moved and scaled, so only translate, scale and opacity are animated. Where the browser has CSS scroll-driven animations those are three keyframe animations on the panel's scroll timeline, ranged over the first `distance` pixels, and no script runs while scrolling. Elsewhere the same keyframes are held paused, through the kit, and set from the scroll position. It is tied to the scroll, not to a clock, so slow motion does not apply. With reduced motion (prefers-reduced-motion) there is no in-between: the header is tall until the stretch has been scrolled, then short.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ShrinkingHeaderProps = {
  title: string
  /** A quieter line under the title, which goes as the header condenses. */
  subtitle?: string
  /** A button or two for the top right, which stay put. */
  action?: React.ReactNode
  /** The panel's name, for screen readers, if it is not the title. */
  label?: string
  /** Pixels of scroll over which the header condenses. */
  distance?: number
  /** The title's size when condensed, as a share of its full size. */
  scale?: number
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `distance` (Scroll stretch, px): a number from 40 to 240 in steps of 8. Default 96.
- `scale` (Title, condensed): a number from 0.6 to 1 in steps of 0.01. Default 0.8.

## The feel, in numbers

It is set off by scrolling. Hold to these values; they are the point of the piece.

- **Size against scroll**: 96ms with `linear`. Starts from: 112px tall, title at full size. Why: The Material 3 large top app bar, which gives up its extra height as the content scrolls under it; 80 to 120px of scroll is the usual stretch. It is linear and tied to the scroll, so the length shown here is pixels scrolled, not milliseconds.

The same timing, written as CSS, for reference:

```css
.header { position: sticky; top: 0; height: 112px; }
.plate, .title {
  animation: linear both;
  animation-timeline: scroll(nearest block);
  animation-range: 0px 96px;
}
.plate { animation-name: plate; }
.title { animation-name: title; transform-origin: left; }
@keyframes plate { to { translate: 0 -56px; } }
@keyframes title { to { translate: 0 -38px; scale: 0.8; } }
@media (prefers-reduced-motion: reduce) {
  .plate, .title { animation-timing-function: step-end; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): No in-between sizes: the header is tall at the top and becomes the short bar in one step once the stretch has been scrolled.

## Keyboard and screen readers

The panel is a region named after its title, with a tab stop, so the keyboard scrolls it. The title is a real heading at every size and the header's buttons stay where they are and stay reachable. Nothing takes or moves focus.

## Done when

- The file exports `ShrinkingHeader` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
