Build a React interface motion called `Lightbox`: "Lightbox".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-lightbox.json
```

It writes `components/motion/lightbox.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A thumbnail travels to the middle of the screen and grows to full view on a spring while the page dims behind it, and goes back to its place the same way. Only transforms and opacity move.

## How it works

The full view is laid out at once in a modal <dialog>; it is then put where the thumbnail is with a transform and carried to its own place by a kit spring (FLIP), while the scrim fades in step with it. Closing runs the same spring the other way, from wherever the picture is and at the speed it has, and the dialog closes when the picture is home. The thumbnail is hidden while its picture is away, so there is only ever one. Only transform, opacity and corner radius change. With reduced motion the full view fades in and closes at once. Give both sizes the same proportions.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Lightbox`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LightboxProps = {
  /** The picture: something that draws itself at any size, such as an SVG. It is drawn twice. */
  children: React.ReactNode
  /** The picture's name: the thumbnail's label and the full view's title. */
  label: string
  /** A line under the full view. */
  caption?: React.ReactNode
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** The spring's stiffness. */
  stiffness?: number
  /** The spring's damping. At about 2 x the square root of the stiffness it does not overshoot. */
  damping?: number
  /** How dark the scrim gets, from 0 to 1. */
  scrim?: number
  /** Classes for the thumbnail: its size. */
  className?: string
  /** Classes for the full view: its size. */
  fullClassName?: string
}
```

Defaults, when a prop is left out:

- `Lightbox`: `stiffness = 322`, `damping = 36`, `scrim = 0.8`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 322.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 36.
- `scrim` (Scrim): a number from 0 to 1 in steps of 0.05. Default 0.8.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Travel**: a spring with stiffness 322 and damping 36. Why: A smooth spring (no bounce) at 0.35 seconds: inside the 300 to 400ms Material 3 gives a container transform, and what Motion's layoutId lightboxes use.

The same timing, written as CSS, for reference:

```css
/* The View Transitions API does the travel when the two share a name.
   Call document.startViewTransition(() => show the full view). */
.thumbnail, .full-view { view-transition-name: picture; }
::view-transition-group(picture) {
  animation-duration: 525ms;
  animation-timing-function: linear(0, 0.052, 0.164, 0.296, 0.424, 0.54, 0.638, 0.719, 0.784, 0.835, 0.875, 0.906, 0.93, 0.948, 0.961, 0.971, 0.979, 0.984, 0.989, 0.992, 0.994, 0.996, 0.997, 0.998, 0.998, 0.999, 1);
}
::view-transition-old(root), ::view-transition-new(root) {
  animation-duration: 200ms;
}
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(picture) { animation: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The full view fades in over the page in 150ms and closes at once. Nothing travels.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Lightbox {...feel} open={open} onOpenChange={setOpen} label="Visits this week" caption="31 booked. Thursday is full; Saturday closes at one." className="w-32 sm:w-40">
```

## Keyboard and screen readers

The thumbnail is a button that says it opens the full view. The full view is a native modal dialog named by the picture's title: focus moves to its Close button, Tab stays inside, and Escape, Close or a press on the scrim sends the picture home and returns focus to the thumbnail.

## Done when

- The file exports `Lightbox` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
