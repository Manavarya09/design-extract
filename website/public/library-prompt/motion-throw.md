Build a React interface motion called `Throw`: "Throw with momentum".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-throw.json
```

It writes `components/motion/throw.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A floating card keeps the speed it is released at and glides to a stop inside its panel. Past an edge it rubber-bands; a glide that hits an edge springs back to it.

## How it works

A floating card that can be thrown. While it is dragged it follows the pointer; on release it keeps the speed it was let go at and glides, losing a fixed share of that speed every millisecond, to the place the kit's project() says a throw that fast ends. It stays inside its panel: dragged past an edge it rubber-bands, and a glide that reaches an edge is handed, at the speed it has, to a firm spring that brings it back to the edge. The glide is run on the kit's spring with so much damping that nothing is left of it but the coast, so slow motion reaches it and it can be caught mid-flight. Arrow keys throw it too. With reduced motion it follows the pointer and is where the throw would have ended at once. Place it with CSS inside a positioned panel (className="absolute top-3 left-3"); it moves with translate from there and never leaves the panel.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Throw`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ThrowHandle = { throw(velocityX: number, velocityY: number): void }

export type ThrowProps = {
  /** The share of its speed it keeps each millisecond. 0.998 is a long glide, 0.99 a short one. */
  deceleration?: number
  /** Stiffness of the spring that returns it from past an edge. */
  stiffness?: number
  /** Damping of that spring. Lower bounces more off the edge. */
  damping?: number
  /** The gap it keeps from the panel's edges, in pixels. */
  inset?: number
  /** What it is, for screen readers. */
  label: string
  handle?: React.Ref<ThrowHandle>
  children: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `Throw`: `deceleration = 0.998`, `stiffness = 500`, `damping = 40`, `inset = 12`

## Settings

Each of these is a prop, with this range and default:

- `deceleration` (Speed kept each ms): a number from 0.99 to 0.999 in steps of 0.001. Default 0.998.
- `stiffness` (Edge stiffness): a number from 50 to 1500 in steps of 1. Default 500.
- `damping` (Edge damping): a number from 4 to 80 in steps of 0.5. Default 40.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Edge spring**: a spring with stiffness 500 and damping 40. Why: Motion's drag boundary spring, stiffness 500, with its damping raised from 10 to 40 so the card meets the edge once and stays. The glide before it is not a spring: speed falls by a fixed share each millisecond, 0.998 being the normal deceleration rate of iOS scroll views; Motion's inertia default (power 0.8, time constant 700ms) glides further.

The same timing, written as CSS, for reference:

```css
/* CSS cannot follow a pointer or read its speed. On release, work out
   where the throw ends in script and let a curve shaped like a glide
   take it there:
     end = now + (velocity / 1000) * rate / (1 - rate), kept inside the panel
   A glide at 0.998 is over in about 3 seconds. */
.card {
  touch-action: none;
  translate: var(--x, 0px) var(--y, 0px);
  transition: translate 3s cubic-bezier(0.19, 1, 0.22, 1);
}
.card[data-dragging] { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It follows the pointer, which is the person's own movement, and on release is at once where the throw would have ended, inside the panel.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Throw {...feel} handle={card} label={…} className="absolute top-3 left-3 rounded-card">
```

## Keyboard and screen readers

The card is one tab stop, named after what it shows, with a description of how it moves. Each arrow key throws it that way at a fixed speed, so the keyboard reaches every place the pointer can. Focus stays on the card. Moving it changes nothing in the diary, so nothing is announced.

## Done when

- The file exports `Throw` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
