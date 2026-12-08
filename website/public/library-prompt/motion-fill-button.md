Build a React interface motion called `FillButton`: "Liquid fill button".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-fill-button.json
```

It writes `components/motion/fill-button.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

An outlined button fills on hover or focus: a circle grows from under its bottom edge, so the fill arrives with a curved, rising front and the label changes colour where it passes.

## How it works

An outlined button that fills on hover or keyboard focus: a second layer in the filled colours, with the same label, is uncovered by a circle growing from under the bottom edge, so the fill arrives with a curved, rising front and the label changes colour exactly where the front passes. Moving away drains it faster. A press nudges the whole button smaller. Only clip-path and scale are animated, in CSS transitions, so it turns round mid-fill. With reduced motion the fill fades in and out instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `FillButton`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FillButtonProps = {
  /** The label. */
  children: string
  /** Milliseconds to fill. */
  duration?: number
  /** Milliseconds to drain. Keep it under the fill. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  className?: string
} & Omit<React.ComponentProps<"button">, "children">
```

Defaults, when a prop is left out:

- `FillButton`: `duration = 700`, `exitDuration = 450`, `easing = "cubic-bezier(0.16, 1, 0.3, 1)"`, `type = "button"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Fill, ms): a number from 150 to 1600 in steps of 25. Default 700.
- `exitDuration` (Drain, ms): a number from 100 to 1600 in steps of 25. Default 450.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.16, 1, 0.3, 1)".

## The feel, in numbers

It is set off by pointing at it, and equally by keyboard focus. Hold to these values; they are the point of the piece.

- **Fill**: 700ms with `cubic-bezier(0.16, 1, 0.3, 1)`. Starts from: a circle of no size below the bottom edge. Why: Common practice for a page's one main button on shop sites: around 700ms on an exponential ease-out, which covers the label in the first third and spends the rest settling.
- **Drain**: 450ms with `cubic-bezier(0.5, 0, 0.9, 0.4)`. Starts from: filled. Why: About two thirds of the fill, gathering speed.

The same timing, written as CSS, for reference:

```css
/* <button class="fill" data-label="Add to bag">Add to bag</button> */
.fill { position: relative; overflow: hidden; }
.fill::after {
  content: attr(data-label);
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  background: var(--foreground);
  color: var(--background);
  clip-path: circle(0% at 50% 150%);
  transition: clip-path 450ms cubic-bezier(0.5, 0, 0.9, 0.4);
}
.fill:hover::after,
.fill:focus-visible::after {
  clip-path: circle(160% at 50% 150%);
  transition: clip-path 700ms cubic-bezier(0.16, 1, 0.3, 1);
}
@media (prefers-reduced-motion: reduce) {
  .fill::after { clip-path: none; opacity: 0; transition: opacity 150ms linear; }
  .fill:hover::after, .fill:focus-visible::after { clip-path: none; opacity: 1; transition: opacity 150ms linear; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The fill fades in and out in 150ms; nothing grows or drains, and the press does not shrink it.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FillButton {...feel} onClick={…}>
```

## Keyboard and screen readers

A real button with one label; the filled copy is decoration and hidden from screen readers. Keyboard focus fills it as hover does and shows a focus ring. Both states keep the label's contrast. Nothing takes focus.

## Done when

- The file exports `FillButton` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
