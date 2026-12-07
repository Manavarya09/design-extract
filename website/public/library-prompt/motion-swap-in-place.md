Build a React interface motion called `SwapInPlace`: "Swap in place".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A button's label is replaced in the same slot: Check in fades out as Checked in fades in over it, both blurred by 2px mid-way so the overlap is never read. Nothing travels.

## How it works

One thing replaces another in the same slot: a button's label, an icon. Change swapKey and the old content fades out while the new fades in on top of it, both a little blurred mid-way, which hides the moment the two overlap. Nothing travels. The old content stays in the page until it has gone (the kit's usePresence); swap back mid-flight and each turns round from where it is. The slot is as wide as the wider of the two while they cross, so give it a fixed width if they differ. With reduced motion the content changes at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SwapInPlaceProps = {
  /** Names what is shown. When it changes, the content swaps. */
  swapKey: string
  children?: React.ReactNode
  /** Milliseconds for the new content to arrive. */
  duration?: number
  /** Milliseconds for the old content to go. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Pixels of blur at the far end of the fade. 0 is a plain crossfade. */
  blur?: number
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (In, ms): a number from 50 to 600 in steps of 10. Default 150.
- `exitDuration` (Out, ms): a number from 50 to 600 in steps of 10. Default 100.
- `blur` (Blur, px): a number from 0 to 8 in steps of 0.5. Default 2.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **New content**: 150ms with `ease-out`. Starts from: opacity 0, blur $blur px. Why: Common practice for a swap in one slot: in over 150ms, the short step of a duration scale, with a 2px blur so the two labels are never both sharp at once.
- **Old content**: 100ms with `ease-out`. Starts from: opacity 1, sharp. Why: Common practice: out in 100ms, two thirds of the way in, so the old label is gone before the new one is sharp.

The same timing, written as CSS, for reference:

```css
/* Both labels sit in one grid cell; hide the one that is not shown. */
.slot { display: inline-grid; }
.slot > * {
  grid-area: 1 / 1;
  transition:
    opacity 150ms ease-out,
    filter 150ms ease-out,
    display 150ms allow-discrete;
}
.slot > [hidden] {
  display: none;
  opacity: 0;
  filter: blur(2px);
  transition-duration: 100ms;
}
@starting-style {
  .slot > * { opacity: 0; filter: blur(2px); }
}
@media (prefers-reduced-motion: reduce) {
  .slot > *, .slot > [hidden] { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The label changes at once, with no fade and no blur.

## Keyboard and screen readers

The button keeps its place, size and focus; only its name changes. The content on its way out is hidden from screen readers, so the button is never read with two names. In the demo a status line says the patient is checked in.

## Done when

- The file exports `SwapInPlace` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
