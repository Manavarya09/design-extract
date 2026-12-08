Build a React interface motion called `ZoomCard`: "Slow zoom card".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-zoom-card.json
```

It writes `components/motion/zoom-card.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

On hover or focus a card's picture grows a little inside its frame, slowly, and a View label slides in beside the title. It sinks back a little faster.

## How it works

Moving away lets it sink back, a little faster. The frame does not change size, so the grid around it is still. Only scale, translate and opacity are animated, in CSS transitions, so it turns round from wherever it has got to. With reduced motion the picture stays its size and the label simply appears.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ZoomCard`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `muted`, `muted-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ZoomCardProps = {
  href: string
  /** The card's name. */
  title: string
  /** A second line under the name. */
  note?: string
  /** The words that slide in on hover. */
  action?: string
  /** The picture. It should fill its frame. */
  media: React.ReactNode
  /** Milliseconds the picture takes to grow. */
  duration?: number
  /** Milliseconds it takes to sink back. */
  exitDuration?: number
  /** The size it grows to, where 1 is its own size. */
  zoom?: number
  /** The curve, as CSS. A long, soft ease-out. */
  easing?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `ZoomCard`: `action = "View"`, `duration = 1400`, `exitDuration = 900`, `zoom = 1.08`, `easing = "cubic-bezier(0.22, 1, 0.36, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Grows, ms): a number from 200 to 3000 in steps of 50. Default 1400.
- `exitDuration` (Sinks back, ms): a number from 150 to 3000 in steps of 50. Default 900.
- `zoom` (Grows to, times): a number from 1 to 1.3 in steps of 0.01. Default 1.08.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.22, 1, 0.36, 1)".

## The feel, in numbers

It is set off by pointing at it, and equally by keyboard focus. Hold to these values; they are the point of the piece.

- **Picture grows**: 1400ms with `cubic-bezier(0.22, 1, 0.36, 1)`. Starts from: its own size. Why: Common practice on shop grids: a small growth, under a tenth, over more than a second on a soft quintic ease-out, so it never finishes before the pointer has moved on.
- **Picture sinks back**: 900ms with `cubic-bezier(0.22, 1, 0.36, 1)`. Starts from: grown. Why: About two thirds of the growth, on the same curve.

The same timing, written as CSS, for reference:

```css
.card .frame { overflow: hidden; }
.card img {
  transition: scale 900ms cubic-bezier(0.22, 1, 0.36, 1);
}
.card:hover img,
.card:focus-visible img {
  scale: 1.08;
  transition-duration: 1400ms;
}
@media (prefers-reduced-motion: reduce) {
  .card img { transition: none; scale: 1 !important; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The picture keeps its size. The View label appears at once on hover and focus.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ZoomCard {...feel} href={…} title={good.name} note={…} media={…} />
```

## Keyboard and screen readers

The whole card is one link, named by its title, its note and the action. Keyboard focus does what hover does and shows a focus ring. The frame does not change size, so nothing around it moves. Nothing takes focus.

## Done when

- The file exports `ZoomCard` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
