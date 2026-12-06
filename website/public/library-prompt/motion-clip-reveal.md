Build a React interface motion called `ClipReveal`: "Clip reveal".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A filter panel is wiped open from its top edge with clip-path, and covered again faster. The panel does not move or change size: its contents stay put and are uncovered.

## How it works

A panel is wiped open along one edge. The panel itself does not move or change size: clip-path uncovers it from the edge it hangs from, and covers it again, faster, when it closes. So the contents stay put and are simply shown, which reads as a blind being drawn. The entrance is CSS (@starting-style); the kit's usePresence keeps the panel in the page until the exit has played, and reversing mid-flight turns round from where it is. Shown from the first render, it is simply there. With reduced motion it fades in and out and nothing is wiped. The panel is clipped 4px outside its own box on three sides, so a focus ring on its edge still shows; a shadow wider than that is cut.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ClipRevealProps = {
  /** Whether it is open. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to open. */
  duration?: number
  /** Milliseconds to close. Keep it under the opening. */
  exitDuration?: number
  /** The curve, as CSS. A strong ease-out: quick to start, slow to finish. */
  easing?: string
  /** The edge it opens from: the one its trigger is on. */
  edge?: "top" | "right" | "bottom" | "left"
  id?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (Open, ms): a number from 100 to 1000 in steps of 10. Default 350.
- `exitDuration` (Close, ms): a number from 50 to 1000 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.05, 0.7, 0.1, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Open**: 350ms with `cubic-bezier(0.05, 0.7, 0.1, 1)`. Starts from: clipped to its top edge. Why: Material 3 emphasized decelerate; 350ms sits in Material's medium durations, which a wipe needs because the eye follows the edge the whole way.
- **Close**: 200ms with `cubic-bezier(0.3, 0, 1, 1)`. Starts from: fully shown. Why: Material's emphasized pair closes in 200ms, a little over half the opening, on its standard accelerate curve: leaving starts gently and gathers speed.

The same timing, written as CSS, for reference:

```css
/* Show and hide it with the hidden attribute. */
.panel {
  clip-path: inset(0);
  transition: clip-path 350ms cubic-bezier(0.05, 0.7, 0.1, 1), display 350ms allow-discrete;
}
.panel[hidden] {
  display: none;
  clip-path: inset(0 0 100% 0); /* opens from the top edge */
  transition-duration: 200ms;
  transition-timing-function: cubic-bezier(0.3, 0, 1, 1);
}
@starting-style {
  .panel { clip-path: inset(0 0 100% 0); }
}
@media (prefers-reduced-motion: reduce) {
  .panel { transition: opacity 150ms linear, display 150ms allow-discrete; }
  .panel[hidden] { clip-path: inset(0); opacity: 0; }
  @starting-style {
    .panel { clip-path: inset(0); opacity: 0; }
  }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The panel fades in and out, in 150ms at most, and nothing is wiped.

## Keyboard and screen readers

It wraps whatever you give it and adds no role. In the demo the Filters button says whether the panel is open and names it; the filters are toggle buttons, reached with Tab. While the panel closes it is inert. Focus stays on the button.

## Done when

- The file exports `ClipReveal` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
