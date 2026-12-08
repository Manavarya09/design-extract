Build a React interface motion called `FocusRing`: "Focus ring".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-focus-ring.json
```

It writes `components/motion/focus-ring.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The ring is there on the frame the keyboard reaches a button, then steps 2px out from the edge in a tenth of a second. Only outline-offset moves; the ring is never late.

## How it works

CSS only. The ring's colour and width are never transitioned, so it is never late and never faint; only outline-offset moves, which costs no layout. It shows for keyboard focus (:focus-visible), not for a mouse press, and it goes at once when focus leaves. At rest there is no outline at all, so forced-colours modes draw nothing extra. With reduced motion the ring appears already in place.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `FocusRing`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FocusRingProps = Omit<React.ComponentProps<"button">, "ref"> & {
  /** Pixels between the edge and the ring once it has settled. */
  distance?: number
  /** Milliseconds the ring takes to step out. 0 puts it there at once. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Show the ring, wherever focus is. */
  focused?: boolean
}
```

Defaults, when a prop is left out:

- `FocusRing`: `distance = 2`, `duration = 100`, `easing = "ease-out"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Step, ms): a number from 0 to 400 in steps of 10. Default 100.
- `distance` (Offset, px): a number from 0 to 6 in steps of 1. Default 2.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Step out**: 100ms with `ease-out`. Why: Common practice, and the rule in Vercel's interface guidelines that focus is shown at once: the ring is on from the first frame and only its offset moves, in 100ms.

The same timing, written as CSS, for reference:

```css
/* No outline at rest. On keyboard focus the ring is drawn at once,
   against the edge, and only its offset is transitioned. */
.button {
  outline-offset: 0;
  transition: outline-offset 100ms ease-out;
}
.button:focus-visible {
  outline: 2px solid var(--ring);
  outline-offset: 2px;
}
@media (prefers-reduced-motion: reduce) {
  .button { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The ring appears already in its place, with no step.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FocusRing key={name} {...feel} {...(i === 0 ? { "data-motion-trigger": "", focused: shown } : null)} aria-pressed={…} className={…} onClick={…} >
```

## Keyboard and screen readers

A native button. The ring shows for keyboard focus and not for a mouse press, is two pixels wide in the theme's ring colour, and goes at once when focus leaves. Nothing about it is delayed or faded, so a person tabbing quickly always sees where they are.

## Done when

- The file exports `FocusRing` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
