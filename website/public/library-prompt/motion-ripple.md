Build a React interface motion called `Ripple`: "Ripple".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-ripple.json
```

It writes `components/motion/ripple.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Ink spreads across a button from the point where it was pressed and fades once it is let go. A quick tap still shows; presses can overlap.

## How it works

Each press adds a circle centred on the pointer, big enough to reach the farthest corner, which grows from a fifth of its size while the button is held and fades once it is let go. A quick tap still shows: the fade waits until the ink has been on screen for a moment. Presses can overlap; each circle is its own Web Animation, started through the kit so slow motion reaches it, and only scale and opacity are animated. From the keyboard the ink starts at the centre. With reduced motion nothing spreads: the whole button tints at once while it is held.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Ripple`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`, `primary-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type RippleProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** Milliseconds the ink takes to spread. */
  duration?: number
  /** Milliseconds it takes to fade after the release. */
  exitDuration?: number
  /** The curve of the spread, as CSS. */
  easing?: string
  /** Show it pressed, whatever the pointer is doing. */
  pressed?: boolean
}
```

Defaults, when a prop is left out:

- `Ripple`: `duration = 450`, `exitDuration = 250`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Spread, ms): a number from 150 to 1200 in steps of 10. Default 450.
- `exitDuration` (Fade, ms): a number from 50 to 800 in steps of 10. Default 250.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by holding it down. Hold to these values; they are the point of the piece.

- **Spread**: 450ms with `cubic-bezier(0.2, 0, 0, 1)`. Starts from: a fifth of its size, at the pointer. Why: Material 3's ripple: it grows for 450ms on the standard curve, from a fifth of its size, and stays at least 225ms so a tap is seen.
- **Fade**: 250ms with `linear`. Why: Material fades the ink in a straight line once the press ends; 250ms here, a little over half the spread, so it is gone before the next press.

The same timing, written as CSS, for reference:

```css
/* A script adds one .ink per press: a circle centred on the pointer,
   wide enough to reach the farthest corner. It adds .leaving on release
   and removes the element when the fade ends. */
.button { position: relative; overflow: hidden; }
.ink {
  position: absolute;
  border-radius: 50%;
  background: currentColor;
  opacity: 0.2;
  pointer-events: none;
  animation: ink-spread 450ms cubic-bezier(0.2, 0, 0, 1) forwards;
}
.ink.leaving {
  opacity: 0;
  transition: opacity 250ms linear;
}
@keyframes ink-spread {
  from { scale: 0.2; }
}
@media (prefers-reduced-motion: reduce) {
  .ink { inset: 0; border-radius: 0; animation: none; }
  .ink.leaving { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing spreads. The whole button tints at once while it is held and clears at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Ripple {...feel} data-motion-trigger="" pressed={shown} className="w-36 grow sm:grow-0" onClick={…}>
<Ripple {...feel} className={…}>
```

## Keyboard and screen readers

A native button. The ink is decoration and hidden from screen readers. Space and Enter spread it from the centre of the button, and the focus ring is unchanged.

## Done when

- The file exports `Ripple` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
