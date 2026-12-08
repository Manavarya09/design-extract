Build a React interface motion called `PinToTop`: "Pin to top".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-pin-to-top.json
```

It writes `components/motion/pin-to-top.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Pin a row and it travels to the top of its list, passing over the others as they shift down. It carries a tint that fades once it has arrived.

## How it works

Pin a row and the page reorders at once: every row is put back where it was with a transform and travels to its new place (FLIP, through the kit), the pinned one passing over the others. It carries a tint with it that fades once it has arrived, so the eye can find it again after the journey. Unpin it and it goes back to where it belongs, quietly. Change your mind mid-flight and each row sets off from where it is. Nothing in the layout is animated. The pin is a toggle button; focus stays on it as its row moves, and the change is said politely. With reduced motion the rows are in their new order at once. The tint still fades on the pinned row: it is not movement, and it is the only thing left that shows where the row went.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `PinToTop`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `card`, `card-foreground`, `primary`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PinItem = {
  id: string
  /** The row's name, for the pin button and the announcement. */
  label: string
  /** What the row shows beside its pin. */
  content: React.ReactNode
}

export type PinToTopProps = {
  /** The rows, in their own order. Pinned ones are shown first. */
  items: PinItem[]
  /** The ids of the pinned rows, when you hold the state yourself. */
  pinned?: string[]
  onPinnedChange?: (ids: string[]) => void
  /** Milliseconds for the rows to reach their new places. */
  duration?: number
  /** The curve, as CSS. One for things that move and stay. */
  easing?: string
  /** Milliseconds for the tint to fade once the row has arrived. */
  fadeDuration?: number
  /** The name of the list for screen readers. */
  label?: string
  /** What is said when a row is pinned or unpinned. */
  announce?: (label: string, pinned: boolean) => string
  className?: string
}
```

Defaults, when a prop is left out:

- `PinToTop`: `duration = 350`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`, `fadeDuration = 1000`, `announce = (name, on) => (on ? `${name} pinned to the top` : `${name} unpinned`)`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Travel, ms): a number from 100 to 1000 in steps of 10. Default 350.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".
- `fadeDuration` (Tint fades, ms): a number from 200 to 3000 in steps of 50. Default 1000.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Row travels**: 350ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: 350ms on the Material 3 standard curve: its medium durations (250 to 400ms) are for things that cross a good part of the screen, and a row going to the top of a list does.
- **Tint fades**: 1000ms with `ease-out`. Why: Common practice: a highlight that holds for the journey and takes about a second to fade, slow because it is a marker to find, not a movement to follow.

The same timing, written as CSS, for reference:

```css
/* The journey: give each row a name and reorder inside a view transition,
   document.startViewTransition(() => pin(id)). The tint is plain CSS. */
.row { view-transition-name: var(--row); /* row-1, row-2, ... */ }
::view-transition-group(*) {
  animation-duration: 350ms;
  animation-timing-function: cubic-bezier(0.2, 0, 0, 1);
}
.row[data-just-pinned]::after {
  content: "";
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: color-mix(in oklab, var(--primary) 15%, transparent);
  animation: tint 1000ms ease-out 350ms backwards forwards;
}
@keyframes tint { to { opacity: 0; } }
@media (prefers-reduced-motion: reduce) {
  ::view-transition-group(*),
  ::view-transition-old(*),
  ::view-transition-new(*) { animation: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The rows are in their new order at once. The tint still fades on the pinned row: it is a fade, not movement, and it shows where the row went.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PinToTop {...feel} items={items} pinned={pinned} onPinnedChange={setPinned} label="Visits this morning" />
```

## Keyboard and screen readers

An ordered list. Each row's pin is a toggle button that says whether it is pressed; Enter or Space pins and unpins. Focus stays on the button as its row moves, and the change is announced politely.

## Done when

- The file exports `PinToTop` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
