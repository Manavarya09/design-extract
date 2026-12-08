Build a React interface motion called `StackTransition`: "Stacked page change".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-stack-transition.json
```

It writes `components/motion/stack-transition.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A new view slides up over the old one like a card laid on a pile, its top corners squaring off as it lands, while the old view sinks back smaller and dimmer. Going back lifts it off again.

## How it works

One view replaces another the way a card is laid on a pile: the old view sinks back, a little smaller and dimmer, while the new one slides up over it from the bottom edge with rounded top corners that square off as it lands. Going back runs the other way: the top view slides down and away and the one underneath comes forward. Both views are on the page only while it runs; afterwards the old one is gone. Only translate, scale, opacity and the corner radius are animated, through the kit, so slow motion reaches it. With reduced motion the views swap with a short fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `StackTransition`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `card`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StackTransitionProps = {
  /** A name for the view being shown. When it changes, the change is animated. */
  view: string
  /** "forward" lays the new view on top; "back" lifts the old one off. */
  direction?: "forward" | "back"
  /** The view. */
  children: React.ReactNode
  /** Milliseconds for the change. */
  duration?: number
  /** The size the view underneath sinks to, where 1 is its own size. */
  depth?: number
  /** The curve, as CSS. A slow start and a slow end. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}
```

Defaults, when a prop is left out:

- `StackTransition`: `direction = "forward"`, `duration = 1000`, `depth = 0.92`, `easing = "cubic-bezier(0.76, 0, 0.24, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Change, ms): a number from 300 to 2000 in steps of 50. Default 1000.
- `depth` (Sinks to, times): a number from 0.7 to 1 in steps of 0.01. Default 0.92.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.76, 0, 0.24, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **The change**: 1000ms with `cubic-bezier(0.76, 0, 0.24, 1)`. Starts from: the new view below the bottom edge with rounded top corners; the old one sinks back, smaller, at 45% opacity. Why: Common practice for moving between a list and a detail page on award-style shop sites: a second on a quartic ease-in-out, both views moving for the whole of it so neither is seen waiting.

The same timing, written as CSS, for reference:

```css
/* With cross-document or same-document view transitions. */
@media (prefers-reduced-motion: no-preference) {
  ::view-transition-old(root) {
    animation: sink 1000ms cubic-bezier(0.76, 0, 0.24, 1) both;
  }
  ::view-transition-new(root) {
    animation: lay 1000ms cubic-bezier(0.76, 0, 0.24, 1) both;
  }
}
@keyframes sink {
  to { scale: 0.92; opacity: 0.45; translate: 0 -2%; }
}
@keyframes lay {
  from { translate: 0 100%; border-radius: 1.5rem 1.5rem 0 0; }
  to { translate: 0 0; border-radius: 0; }
}
/* Start it with document.startViewTransition(() => showTheNewView()). */
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The new view fades in over 150ms. Nothing slides, shrinks or dims.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<StackTransition {...feel} view={…} direction={…} className="h-[30rem] rounded-card border border-border bg-background text-card-foreground">
```

## Keyboard and screen readers

It adds no role. The outgoing view is inert and hidden from screen readers while it leaves, then removed. It does not move focus: when a view change removes the focused control, move focus to the new view's heading yourself.

## Done when

- The file exports `StackTransition` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
