Build a React interface motion called `Fade`: "Fade".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A status chip appears where it stands and later goes, by opacity alone: 150ms in, 100ms out. Reverse it mid-fade and it turns round from where it is.

## How it works

Something small appears where it stands and later goes, by opacity alone: a status chip, a saved note. The entrance is CSS (@starting-style); the kit's usePresence keeps the element in the page until the exit has played. Hide it mid-entrance, or show it again mid-exit, and the fade turns round from where it is. Shown from the first render, it is simply there: only later arrivals fade. Reduced motion keeps the fade, since nothing moves, and holds it to 150ms at most.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FadeProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to appear. */
  duration?: number
  /** Milliseconds to go. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. Opacity reads well on ease-out or linear. */
  easing?: string
  /** The element to render: a div, or a span inside a line of text. */
  as?: "div" | "span"
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 50 to 600 in steps of 10. Default 150.
- `exitDuration` (Exit, ms): a number from 50 to 600 in steps of 10. Default 100.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 150ms with `ease-out`. Starts from: opacity 0. Why: Common practice: opacity alone covers no distance, so it takes the short step of a duration scale, 150ms, on ease-out.
- **Exit**: 100ms with `ease-out`. Starts from: opacity 1. Why: Exit in about two thirds of the entrance, as Material's paired transitions do.

The same timing, written as CSS, for reference:

```css
/* Show and hide it with the hidden attribute. */
.chip {
  transition: opacity 150ms ease-out, display 150ms allow-discrete;
}
.chip[hidden] {
  display: none;
  opacity: 0;
  transition-duration: 100ms;
}
@starting-style {
  .chip { opacity: 0; }
}
/* Nothing moves, so reduced motion keeps the fade and only caps it. */
@media (prefers-reduced-motion: reduce) {
  .chip { transition-duration: min(150ms, 150ms); }
  .chip[hidden] { transition-duration: min(100ms, 150ms); }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The same fade, held to 150ms at most. Nothing moves, so nothing is taken away.

## Keyboard and screen readers

The fade wraps whatever you give it and adds no role. In the demo the chip sits in a status region that is always in the page, so a screen reader says it when it arrives. While it leaves it is hidden from screen readers. Focus is not touched.

## Done when

- The file exports `Fade` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
