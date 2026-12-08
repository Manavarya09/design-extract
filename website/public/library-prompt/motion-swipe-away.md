Build a React interface motion called `SwipeAway`: "Swipe away".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-swipe-away.json
```

It writes `components/motion/swipe-away.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A toast follows a sideways drag, fading as it goes. Past 45px, or flicked, it leaves that way at the speed it was given; otherwise it springs back.

## How it works

A toast you can push off the screen. Let go past 45 pixels, or flick it faster than 0.4 px/ms, and it carries on that way at the speed it was given and is gone; let go sooner and it springs back. The spring is the kit's, held at the pointer's position while dragging, so the release has no seam. The Dismiss button sends it off the same way for the keyboard, and showing it again mid-flight brings it back from where it is. It arrives from below on a CSS transition. With reduced motion it still follows the pointer, since that is the person's own movement, but arrives with a fade and leaves at once. The region fills the bottom of its nearest positioned ancestor. Pass className="fixed" to pin it to the screen instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SwipeAway`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SwipeAwayProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** A second, quieter line. */
  description?: string
  /** The spring's stiffness. Higher is quicker. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more on the way back. */
  damping?: number
  /** Pixels it must be dragged past to leave on release. */
  threshold?: number
  /** The sideways speed, in pixels a millisecond, that sends it off whatever the distance. */
  velocity?: number
  /** The way it leaves when dismissed without a swipe. */
  side?: "left" | "right"
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 36.
- `threshold` (Leaves past, px): a number from 10 to 160 in steps of 5. Default 45.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Release**: a spring with stiffness 439 and damping 36. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, started at the pointer's speed. The 45px threshold is Sonner's; the 0.4 px/ms flick is the one Vaul uses for its sheet.
- **Enter**: 400ms with `ease`. Starts from: its own height below, opacity 0. Why: Sonner's toast: 400ms on the CSS ease curve.

The same timing, written as CSS, for reference:

```css
/* CSS cannot follow a pointer. Set --x from pointermove while dragging;
   on release set it to 0, or past the edge, and let the spring run. */
.toast {
  touch-action: pan-y;
  translate: var(--x, 0px) 0;
  transition: translate 425ms linear(0, 0.071, 0.221, 0.392, 0.551, 0.684, 0.788, 0.865, 0.919, 0.955, 0.978, 0.992, 1, 1.004, 1.005, 1.005, 1.004, 1.004, 1.003, 1.002, 1.001, 1), opacity 200ms ease-out;
}
.toast[data-dragging] { transition: none; }
.toast[data-state="closed"] { opacity: 0; }
@media (prefers-reduced-motion: reduce) {
  .toast { transition: opacity 150ms; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It arrives with a 150ms fade and leaves at once. A drag still moves it with the pointer, and a short one puts it back at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SwipeAway {...feel} open={open} onOpenChange={(next) => { // Dismissed from the keyboard, focus goes back to the button that sent it. if (!next && document.activeElement?.getAttribute("aria-label") === "Dismiss") tri…>
```

## Keyboard and screen readers

A polite status region that is always in the page, so the toast is announced. It never takes focus. Swiping is never the only way: the Dismiss button, reached with Tab, sends it off the same way. Vertical scrolling still works over it on a touch screen.

## Done when

- The file exports `SwipeAway` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
