Build a React animated effect called `ScrollEntrance`: "Scroll entrance".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/scroll-entrance.json
```

It writes `components/effects/scroll-entrance.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A wrapper that brings its children in as they scroll into view: rising, sliding, growing, wiped open or coming into focus, one after another.

## How it works

A wrapper that brings its direct children in when it scrolls into view: rising, sliding from a side, growing, wiped open or coming into focus, one after another if you ask. It watches the nearest scrolling ancestor, so it works inside a panel as well as on the page.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ScrollEntrance`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ScrollEntranceProps = {
  /** How the children arrive. */
  style?: "rise" | "slide-left" | "slide-right" | "scale" | "clip" | "blur"
  /** How far they travel, in pixels. For "blur" it also sets the blur, for "scale" the starting size. */
  distance?: number
  /** Seconds each child takes. */
  duration?: number
  /** Seconds between one direct child starting and the next. 0 brings them in together. */
  stagger?: number
  /** Run only the first time; otherwise it plays again each time it comes back into view. */
  once?: boolean
  /** How much of the wrapper must be in view before it starts, from 0 to 1. */
  amount?: number
  /** The curve of the movement. */
  easing?: "smooth" | "gentle" | "spring"
  /** The element to render. */
  as?: React.ElementType
  className?: string
  /** Each direct child must be an element; text on its own is not moved. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `ScrollEntrance`: `style = "rise"`, `distance = 28`, `duration = 0.7`, `stagger = 0.09`, `once = false`, `amount = 0.25`, `easing = "smooth"`

## Settings

Each of these is a prop, with this range and default:

- `style` (Style (the cards)): one of "rise", "slide-left", "slide-right", "scale", "clip", "blur". Default "rise".
- `distance` (Distance, px): a number from 0 to 120 in steps of 4. Default 28.
- `duration` (Duration, seconds): a number from 0.2 to 2 in steps of 0.05. Default 0.7.
- `stagger` (Delay between children, seconds): a number from 0 to 0.4 in steps of 0.01. Default 0.09.
- `easing` (Easing): one of "smooth", "gentle", "spring". Default "smooth".
- `amount` (Share in view before it starts): a number from 0 to 1 in steps of 0.05. Default 0.25.
- `once` (Only the first time): true or false. Default false.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ScrollEntrance key={round} {...rest} style={style} distance={…} stagger={…} duration={…} amount={0} className="grid grid-cols-3 gap-6" >
<ScrollEntrance {...rest} style="clip" className="max-w-2xl">
<ScrollEntrance {...rest} style={style} className="mt-28 grid gap-4 sm:grid-cols-3">
```

## Keyboard and screen readers

The children are ordinary content in their normal order, and nothing is hidden from screen readers. Before it runs they are only made transparent, and only when motion is allowed, so with reduced motion everything is shown at once and nothing moves.

## Done when

- The file exports `ScrollEntrance` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
