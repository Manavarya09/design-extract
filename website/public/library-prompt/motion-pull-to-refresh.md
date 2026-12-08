Build a React interface motion called `PullToRefresh`: "Pull to refresh".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-pull-to-refresh.json
```

It writes `components/motion/pull-to-refresh.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A list pulled down from its top follows at half the pointer's distance while a ring fills. Let go past 70px and it waits with the ring turning, then springs back.

## How it works

A list that can be pulled down from its top to ask for newer content. The list follows the pointer at a share of its distance (the resistance), a ring above it fills as the pull nears the threshold, and letting go past the threshold starts the refresh: the list settles a little way down with the ring turning, and goes back up when `refreshing` turns false. Let go short of the threshold and it goes straight back. Every return is the kit's spring, held at the pointer while pulling, so the release has no seam and carries the speed of the hand. The parent holds `refreshing`, so a Refresh button that calls the same handler does exactly what the pull does. Only translate, opacity and the ring's dash are animated. With reduced motion the list still follows the pointer, since that is the person's own movement, takes and leaves its waiting place at once, and the ring breathes in opacity instead of turning.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `PullToRefresh`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `muted-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PullToRefreshProps = {
  /** Whether new content is being fetched. Set it true in onRefresh and false when done. */
  refreshing: boolean
  /** Called when a pull is let go past the threshold. */
  onRefresh: () => void
  /** Pixels the list must be down for a release to refresh. */
  threshold?: number
  /** The share of the pointer's travel the list follows: 0.5 is half. */
  resistance?: number
  /** Stiffness of the spring that returns the list. */
  stiffness?: number
  /** Damping of that spring. */
  damping?: number
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}
```

Defaults, when a prop is left out:

- `PullToRefresh`: `threshold = 70`, `resistance = 0.5`, `stiffness = 439`, `damping = 42`

## Settings

Each of these is a prop, with this range and default:

- `threshold` (Refresh past, px): a number from 40 to 120 in steps of 2. Default 70.
- `resistance` (Follows by): a number from 0.2 to 1 in steps of 0.05. Default 0.5.
- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 42.

## The feel, in numbers

It is set off by dragging. Hold to these values; they are the point of the piece.

- **Return**: a spring with stiffness 439 and damping 42. Why: Apple's smooth spring (no bounce) at 0.3 seconds, as stiffness and damping, started at the speed of the release. Following at half the pointer's distance and refreshing past 60 to 80px is the iOS pattern.

The same timing, written as CSS, for reference:

```css
/* CSS cannot follow a pointer. While pulling from the top, set
   --y to the pointer's travel times 0.5; on release set it to
   the waiting height if --y passed 70px, or to 0. */
.list {
  overscroll-behavior: contain;
  translate: 0 var(--y, 0px);
  transition: translate 450ms linear(0, 0.064, 0.198, 0.348, 0.487, 0.606, 0.703, 0.779, 0.838, 0.882, 0.915, 0.939, 0.956, 0.969, 0.978, 0.984, 0.989, 0.992, 0.995, 0.996, 0.997, 0.998, 0.999, 1);
}
.list[data-pulling] { transition: none; }
.ring[data-refreshing] { animation: turn 700ms linear infinite; }
@keyframes turn { to { rotate: 1turn; } }
@media (prefers-reduced-motion: reduce) {
  .list { transition: none; }
  .ring[data-refreshing] { animation: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The list still follows the pointer, which is the person's own movement, but takes and leaves its waiting place at once, and the ring breathes in opacity instead of turning.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PullToRefresh {...feel} refreshing={refreshing} onRefresh={refresh} label="Waiting room" className={…}>
```

## Keyboard and screen readers

The pull is never the only way: the same handler sits behind an ordinary Refresh button. The list is a named region with a tab stop that says it is busy while refreshing, and a polite status says Refreshing. The ring and its words are a picture of that and are hidden from screen readers. Focus is never moved.

## Done when

- The file exports `PullToRefresh` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
