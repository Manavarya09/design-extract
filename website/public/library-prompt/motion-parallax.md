Build a React interface motion called `Parallax`: "Parallax picture".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-parallax.json
```

It writes `components/motion/parallax.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A picture drifts inside its frame as the page scrolls, moving less than the text around it, so it seems to sit behind a window. Tied to the scroll position, not to a clock.

## How it works

A picture in a frame moves more slowly than the page it is on: as the frame crosses the screen, the picture inside drifts the other way by a set distance, so it seems to sit behind a window. It is a CSS scroll-driven animation on the frame's own view timeline, so it is tied to the scroll position exactly, runs off the main thread and needs no script. Where the browser has no view timelines the picture simply stays still. It is tied to the scroll, not to a clock: it has no duration and slow motion does not apply to it. With reduced motion the picture does not drift.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Parallax`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ParallaxProps = {
  /** The picture. It should fill the layer it is given. */
  children: React.ReactNode
  /** How far the picture drifts each way, in pixels at the default text size. */
  shift?: number
  /** How the drift follows the scroll, as a CSS easing. Linear is the honest one. */
  easing?: string
  /** Give the frame its size here. */
  className?: string
}
```

Defaults, when a prop is left out:

- `Parallax`: `shift = 48`, `easing = "linear"`

## Settings

Each of these is a prop, with this range and default:

- `shift` (Drift, px): a number from 0 to 120 in steps of 4. Default 48.
- `easing` (Mapping): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "linear".

## The feel, in numbers

It is set off by scrolling. Hold to these values; they are the point of the piece.

- **Drift against scroll**: tied to the scroll position, not to time, mapped with `linear`. Starts from: moved up by the drift as the frame enters, down by the same as it leaves. Why: Common practice: a drift of about a sixth of the frame's height, linear against the scroll. It is a CSS scroll-driven animation, so the length shown stands for the frame crossing the screen, not for a time.

The same timing, written as CSS, for reference:

```css
.frame {
  position: relative;
  overflow: hidden;
  view-timeline: --frame block;
}
.frame img {
  position: absolute;
  inset: -48px 0; /* taller than the frame by the drift, each way */
  width: 100%;
  height: calc(100% + 2 * 48px);
  object-fit: cover;
}
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .frame img {
      animation: drift linear both;
      animation-timeline: --frame;
    }
  }
}
@keyframes drift {
  from { translate: 0 -48px; }
  to { translate: 0 48px; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The picture does not drift: it stays still in its frame.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Parallax {...feel} className="h-72 rounded-card bg-muted">
```

## Keyboard and screen readers

It wraps whatever you give it and adds no role. In the demo the article is a named region with a tab stop, so the arrow keys, Page Down, Space and End scroll it. Nothing takes or moves focus.

## Done when

- The file exports `Parallax` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
