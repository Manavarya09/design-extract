Build a React interface motion called `HideOnScroll`: "Hide on scroll down".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-hide-on-scroll.json
```

It writes `components/motion/hide-on-scroll.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A panel's header slides away as the list is scrolled down and returns as soon as it is scrolled up, or when focus moves into it.

## How it works

A scrolling panel whose header gets out of the way while you read down and comes back the moment you scroll up. The direction is read from the panel's own scroll position; a turn has to go further than a small threshold before it counts, so a trembling finger or a wheel settling does not flap the header. The header is sticky and moves by its own height on one CSS transition, so a change of mind mid-slide turns it round from where it is. It also comes back when focus moves into it, and it is always there at the top of the panel. With reduced motion it is shown or hidden at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `HideOnScroll`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HideOnScrollProps = {
  /** What goes in the header. */
  header: React.ReactNode
  /** The panel's name, for screen readers. It is a region that can be scrolled from the keyboard. */
  label: string
  /** Milliseconds the header takes to slide, either way. */
  duration?: number
  /** The curve of the slide, as CSS. */
  easing?: string
  /** Pixels a scroll has to travel one way before the header answers. */
  threshold?: number
  /** The scrolling element, should you need it. */
  scrollRef?: React.Ref<HTMLDivElement>
  /** Give the panel its height here. */
  className?: string
  children: React.ReactNode
}
```

Defaults, when a prop is left out:

- `HideOnScroll`: `duration = 200`, `easing = "ease-out"`, `threshold = 8`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Slide, ms): a number from 60 to 800 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".
- `threshold` (Threshold, px): a number from 0 to 64 in steps of 1. Default 8.

## The feel, in numbers

It is set off by scrolling. Hold to these values; they are the point of the piece.

- **Return**: 200ms with `ease-out`. Starts from: its own height above. Why: Common practice: 200ms on ease-out, short because it happens on every change of direction and must not lag the scroll. The 8px threshold keeps a settling wheel from flapping it.
- **Leave**: 200ms with `ease-out`. Starts from: in place. Why: The same 200ms ease-out: it leaves no slower than it comes back.

The same timing, written as CSS, for reference:

```css
.header {
  position: sticky;
  top: 0;
  transition: translate 200ms ease-out;
}
.header[data-hidden] { translate: 0 -100%; }
.header:focus-within { translate: 0 0; }
@media (prefers-reduced-motion: reduce) {
  .header { transition: none; }
}

/* script: on scroll, note where the direction last turned; set
   data-hidden once the scroll is 8px below that point, and
   remove it once it is 8px above. */
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The header is shown or hidden at once, with no slide.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HideOnScroll {...feel} scrollRef={panel} label="Today's visits" className="h-72" header={…} >
```

## Keyboard and screen readers

The panel is a named region with a tab stop, so the arrow keys, Page Down and Space scroll it. The header stays in the page and in the tab order while it is out of sight; moving focus to anything in it brings it back first, and it does not leave while focus is inside. Focus is never moved.

## Done when

- The file exports `HideOnScroll` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
