Build a React interface motion called `GallerySwap`: "Gallery wipe".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A gallery's main picture changes by a slow wipe with depth: the next one is uncovered from the side you are heading toward while the one it replaces slides the other way underneath.

## How it works

The main picture of a gallery changes by a slow wipe with depth: the next picture is uncovered from the side you are heading toward, by clip-path, while it slides the last of the way into place, and the picture it replaces slides a little the other way underneath, so the two seem to be on different planes. Going back wipes from the other side. Both pictures are on the page only while it runs. Only clip-path and translate are animated, through the kit, so slow motion reaches it. With reduced motion the pictures swap with a short fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type GallerySwapProps = {
  /** Which slide is shown, from 0. */
  index: number
  /** The slides. Each should fill the frame. */
  slides: React.ReactNode[]
  /** Milliseconds for the change. */
  duration?: number
  /** How far each picture slides during the wipe, in percent of the width. */
  drift?: number
  /** The curve, as CSS. A slow start and a slow end. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (Wipe, ms): a number from 300 to 2400 in steps of 50. Default 1100.
- `drift` (Slide, % of width): a number from 0 to 40 in steps of 1. Default 14.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.76, 0, 0.24, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **The wipe**: 1100ms with `cubic-bezier(0.76, 0, 0.24, 1)`. Starts from: the next picture cut away to one side and set off by the drift; the old one slides the same distance the other way. Why: Common practice for a product or journal gallery on award-style sites: a little over a second on a quartic ease-in-out, with a small counter-slide so the two pictures read as two planes.

The same timing, written as CSS, for reference:

```css
/* Put the next picture over the current one and give it .in (or .in.back). */
.gallery { position: relative; overflow: hidden; }
.gallery img { position: absolute; inset: 0; }
.gallery img.in { animation: wipe 1100ms cubic-bezier(0.76, 0, 0.24, 1) both; }
.gallery img.out { animation: slide-away 1100ms cubic-bezier(0.76, 0, 0.24, 1) both; }
@keyframes wipe {
  from { clip-path: inset(0 0 0 100%); object-position: calc(50% + 14%) 50%; }
  to { clip-path: inset(0); object-position: 50% 50%; }
}
@keyframes slide-away {
  to { translate: -14% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .gallery img.in { animation: fade 150ms linear both; }
  .gallery img.out { animation: none; }
  @keyframes fade { from { opacity: 0; } }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The pictures swap with a 150ms fade. Nothing is wiped or slides.

## Keyboard and screen readers

It adds no role and holds no controls: give it the index and it shows that slide. In the demo Previous and Next are real buttons that stay in place and keep focus, and the caption beside them is announced politely when it changes. The outgoing picture is hidden from screen readers.

## Done when

- The file exports `GallerySwap` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
