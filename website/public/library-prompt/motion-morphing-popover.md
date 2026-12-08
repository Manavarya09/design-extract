Build a React interface motion called `MorphingPopover`: "Morphing popover".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-morphing-popover.json
```

It writes `components/motion/morphing-popover.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The button itself grows into the panel it opens, on a spring, and shrinks back into the button. Its label stays put; the rest of the panel fades in 100ms after the growth starts.

## How it works

The panel is laid out at full size over the button and cut down to the button's box with clip-path; a kit spring opens the cut. Nothing is scaled, so the label never stretches and the edge stays one pixel wide, and nothing in the layout is animated. The label sits where the button's label was, so it reads as one object; the rest of the panel fades in a moment after the growth starts and out at once when it shrinks. Close it mid-flight and the spring turns round from where it is, at the speed it has. With reduced motion the panel is there, or gone, at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `MorphingPopover`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MorphingPopoverProps = {
  /** The button's words. They stay as the panel's heading. */
  label: string
  /** Something small before the label. */
  icon?: React.ReactNode
  children?: React.ReactNode
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Which edge of the button the panel keeps: it grows away from that edge, and down. */
  align?: "start" | "end"
  /** The spring's stiffness. */
  stiffness?: number
  /** The spring's damping. At about 2 x the square root of the stiffness it stops overshooting. */
  damping?: number
  /** Milliseconds the panel's contents wait before they fade in. */
  contentDelay?: number
  /** Classes for the panel: its width. */
  panelClassName?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `MorphingPopover`: `align = "start"`, `stiffness = 322`, `damping = 32`, `contentDelay = 100`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 322.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 32.
- `contentDelay` (Contents wait, ms): a number from 0 to 400 in steps of 10. Default 100.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Growth**: a spring with stiffness 322 and damping 32. Why: A 0.35 second spring with a bounce of 0.1: the shared-element layout spring Motion's layoutId examples use for a button that becomes a panel.
- **Contents**: 200ms with `ease-out`. Why: Common practice: contents fade in about 100ms after the container starts to grow, so nothing is read while it moves, and leave in 75ms.

The same timing, written as CSS, for reference:

```css
/* The panel lies over the button at full size and is cut down to the
   button's box. Set --cut-x and --cut-y to the difference in size. A
   spring baked into linear() loses its speed when interrupted. */
.panel {
  clip-path: inset(0 var(--cut-x) var(--cut-y) 0 round 10px);
  transition: clip-path 483ms linear(0, 0.053, 0.171, 0.311, 0.451, 0.577, 0.683, 0.769, 0.836, 0.887, 0.924, 0.951, 0.97, 0.983, 0.991, 0.996, 0.999, 1.001, 1.002, 1.002, 1.002, 1.002, 1.001, 1.001, 1);
}
.panel[data-state="open"] { clip-path: inset(0 0 0 0 round 10px); }
.panel-contents {
  opacity: 0;
  transition: opacity 75ms ease-out;
}
.panel[data-state="open"] .panel-contents {
  opacity: 1;
  transition: opacity 200ms ease-out 100ms;
}
@media (prefers-reduced-motion: reduce) {
  .panel, .panel-contents { transition: none !important; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The panel is there, and gone, at once: no growing, and its contents do not fade.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MorphingPopover {...feel} open={open} onOpenChange={setOpen} label="Add a note" icon={Plus} panelClassName="w-[min(20rem,calc(100vw-5.25rem))]">
```

## Keyboard and screen readers

The button says it opens a dialog and whether it is open. Opening it moves focus to the first field; Escape, Cancel or a press outside closes it and focus returns to the button, which is the same element throughout. The panel is named by the label it grew from.

## Done when

- The file exports `MorphingPopover` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
