Build a React interface motion called `NavMarker`: "Nav active marker".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-nav-marker.json
```

It writes `components/motion/nav-marker.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A sidebar's marker travels up or down to the current page on a spring with no overshoot. Go somewhere else mid-flight and it turns from where it is, keeping its speed.

## How it works

A sidebar whose marker, a tinted row with a bar at its edge, travels up or down to the current page instead of vanishing from one row and appearing on another. It rides a spring with no overshoot: go to another page while it is still travelling and it turns toward the new row from where it is, at the speed it has. Only the marker's translate is animated; the links are ordinary links. With reduced motion the marker is on the current row at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `NavMarker`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `muted-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type NavMarkerItem = {
  id: string
  label: string
  /** Where the link goes. */
  href?: string
  /** Something small at the end of the row, such as a count. */
  note?: React.ReactNode
}

export type NavMarkerProps = {
  items: NavMarkerItem[]
  /** The current page's id, when you hold the state yourself. */
  value?: string
  /** The current page at the start, when you do not. */
  defaultValue?: string
  /** Called when a link is followed. Prevent the event's default to stay on the page. */
  onValueChange?: (id: string, event: React.MouseEvent<HTMLAnchorElement>) => void
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** Extra attributes for one link. */
  itemProps?: (item: NavMarkerItem) => React.ComponentProps<"a"> | undefined
  /** The name of the navigation for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `NavMarker`: `stiffness = 439`, `damping = 41.9`, `label = "Main"`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.1. Default 41.9.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Marker**: a spring with stiffness 439 and damping 41.9. Why: Apple's smooth spring (no bounce) at 0.3 seconds, as stiffness and damping: navigation should arrive, not wobble. The plain alternative is 200ms ease-out.

The same timing, written as CSS, for reference:

```css
/* The spring baked into linear(). It forgets its speed when it is
   interrupted; use the component for the real thing.
   Set --row on the list to the current row's number, from 0. */
.nav { position: relative; }
.nav .marker {
  position: absolute; inset: 0 0 auto 0; height: 36px; z-index: -1;
  translate: 0 calc(var(--row) * 38px);
  transition: translate 442ms linear(0, 0.067, 0.206, 0.36, 0.501, 0.621, 0.718, 0.792, 0.849, 0.891, 0.922, 0.945, 0.961, 0.973, 0.981, 0.987, 0.991, 0.994, 0.996, 0.997, 0.998, 0.999, 1);
}
@media (prefers-reduced-motion: reduce) {
  .nav .marker { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The marker is on the current row at once; the label colours change with no fade.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<NavMarker {...feel} items={PAGES} value={page} label="Harbor" className="w-40 shrink-0 border-r border-border p-2 sm:w-48" itemProps={…} onValueChange={…} />
```

## Keyboard and screen readers

A navigation landmark holding a list of ordinary links: Tab moves through them, Enter follows one, and the current page's link says it is the current page. The marker is decoration and hidden from screen readers.

## Done when

- The file exports `NavMarker` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
