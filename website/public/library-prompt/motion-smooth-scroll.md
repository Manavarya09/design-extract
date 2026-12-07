Build a React interface motion called `SmoothScroll`: "Smooth wheel scroll".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A panel whose mouse wheel is eased: each notch sets where the panel is heading and it glides there, starting at once and landing softly. Touch, keyboard and scrollbar are untouched.

## How it works

A scrolling panel whose mouse wheel is eased. A notched wheel moves a page in jumps; here each turn of the wheel only sets where the panel is heading, and the panel glides there, closing a fixed share of the remaining distance every moment, so it starts at once and lands softly. More turns while it is moving simply move the target, and it carries on without a stop. Everything else is left to the browser: touch, the keyboard, the scrollbar and "find in page" scroll exactly as they always do, and at either end the wheel is handed back so the page outside can scroll. The glide runs on the kit's frame loop. With reduced motion the wheel is not touched at all.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SmoothScrollProps = {
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** Milliseconds in which the panel closes about two thirds of the distance left. Higher is softer and slower. */
  smoothing?: number
  /** How far one notch of the wheel moves the target, as a multiple of the browser's own distance. */
  reach?: number
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `smoothing` (Smoothing, ms): a number from 40 to 800 in steps of 10. Default 220.
- `reach` (Reach, times): a number from 0.5 to 3 in steps of 0.1. Default 1.

## The feel, in numbers

It is set off by scrolling. Hold to these values; they are the point of the piece.

- **Glide to the target**: 220ms with `cubic-bezier(0.16, 1, 0.3, 1)`. Starts from: where it is; it closes about two thirds of the distance left in this time, and so on. Why: The usual smoothing on award-style sites: an exponential approach, which starts at full speed and never overshoots. About 200ms keeps the page in step with the hand; much more and it feels as if it is on a string.

The same timing, written as CSS, for reference:

```css
/* CSS cannot ease a wheel. The nearest thing in CSS eases only jumps
   made by links and scripts, not the wheel itself: */
.panel {
  overflow-y: auto;
}
@media (prefers-reduced-motion: no-preference) {
  .panel { scroll-behavior: smooth; }
}
/* For the glide, on each wheel event add deltaY * 1 to a target,
   and every frame move scrollTop toward it by
   (target - scrollTop) * (1 - exp(-dt / 220)), dt in ms. */
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The wheel is not touched: the panel scrolls exactly as the browser scrolls it.

## Keyboard and screen readers

The panel is a named region with a tab stop, so the arrow keys, Page Down, Space and End scroll it as usual; any key, press or touch stops the glide at once. At either end the wheel is handed back so the page outside scrolls. Nothing takes or moves focus.

## Done when

- The file exports `SmoothScroll` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
