Build a React interface motion called `MenuOverlay`: "Full-screen menu".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-menu-overlay.json
```

It writes `components/motion/menu-overlay.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A sheet in the page's inverse colours is drawn down over the whole view on a slow ease-in-out, then the links rise out of masks one after another. It closes faster.

## How it works

A menu that takes over the whole view. A sheet in the page's inverse colours is drawn down from the top edge with clip-path, on a slow ease-in-out, and once it is most of the way down the links rise out of their own masks one after another. Closing is quicker: the links drop away together and the sheet is drawn back up. The sheet and the links never change size or place in the layout: only clip-path, translate and opacity are animated, in CSS transitions, so it turns round mid-flight. While it is closed the menu is inert. Escape closes it. Focus is never moved: the button that opens it stays on top and becomes the button that closes it. With reduced motion the sheet fades and the links do not move.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `MenuOverlay`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MenuItem = { label: string; href: string; note?: string }

export type MenuOverlayProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  items: MenuItem[]
  /** The menu's name, for screen readers. */
  label?: string
  /** A line at the foot of the sheet. */
  footer?: React.ReactNode
  /** Milliseconds for the sheet to come down. */
  duration?: number
  /** Milliseconds for it to go back up. Keep it under the way down. */
  exitDuration?: number
  /** Milliseconds between one link rising and the next. */
  stagger?: number
  /** The curve of the sheet, as CSS. A slow start and a slow end. */
  easing?: string
  id?: string
  /** It fills its nearest positioned parent. */
  className?: string
}
```

Defaults, when a prop is left out:

- `MenuOverlay`: `label = "Menu"`, `duration = 900`, `exitDuration = 600`, `stagger = 70`, `easing = "cubic-bezier(0.76, 0, 0.24, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Comes down, ms): a number from 300 to 1800 in steps of 50. Default 900.
- `exitDuration` (Goes up, ms): a number from 200 to 1800 in steps of 50. Default 600.
- `stagger` (Between links, ms): a number from 0 to 200 in steps of 10. Default 70.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.76, 0, 0.24, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Sheet comes down**: 900ms with `cubic-bezier(0.76, 0, 0.24, 1)`. Starts from: drawn up to the top edge; the links follow from 45% of the way, rising on an exponential ease-out. Why: Common practice for a full-screen menu on studio and shop sites: just under a second on a quartic ease-in-out, slow at both ends, with the links starting before the sheet has landed so the two overlap.
- **Sheet goes up**: 600ms with `cubic-bezier(0.76, 0, 0.24, 1)`. Starts from: fully down. Why: Two thirds of the way down; the links drop away at once so the sheet leaves clean.

The same timing, written as CSS, for reference:

```css
/* Toggle .open on the nav, and the inert attribute with it. Links: style="--i: 0" ... */
.menu {
  position: fixed;
  inset: 0;
  clip-path: inset(0 0 100% 0);
  transition: clip-path 600ms cubic-bezier(0.76, 0, 0.24, 1);
}
.menu.open {
  clip-path: inset(0);
  transition-duration: 900ms;
}
.menu li { overflow: hidden; }
.menu a {
  display: block;
  translate: 0 125%;
  opacity: 0;
  transition: translate 200ms ease-in, opacity 200ms ease-in;
}
.menu.open a {
  translate: 0 0;
  opacity: 1;
  transition: translate 900ms cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: calc(900ms * 0.45 + var(--i) * 70ms);
}
@media (prefers-reduced-motion: reduce) {
  .menu, .menu.open { clip-path: none; transition: opacity 150ms linear; }
  .menu { opacity: 0; }
  .menu.open { opacity: 1; }
  .menu a, .menu.open a { translate: none; opacity: 1; transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The sheet fades in and out in 150ms and the links are simply there.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MenuOverlay {...feel} id={id} open={open} onOpenChange={setOpen} items={ITEMS} label="Halden" footer="Free delivery in Norway over EUR 80" />
```

## Keyboard and screen readers

A named navigation landmark that the Menu button says is expanded and controls. While it is closed it is inert, so no hidden link can be reached. Escape closes it. Focus is never moved: the button stays on top of the sheet and becomes Close.

## Done when

- The file exports `MenuOverlay` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
