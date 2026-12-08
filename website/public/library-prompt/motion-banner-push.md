Build a React interface motion called `BannerPush`: "Banner push".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-banner-push.json
```

It writes `components/motion/banner-push.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A banner opens above the content and pushes it down, then closes faster. The layout changes at once; the banner and the content travel with transforms only.

## How it works

No height is animated. The banner takes its room at once; the content is put back where it was with a transform and travels to its new place (FLIP, through the kit) while the banner slides down from behind the top edge on the same clock, so the two read as one piece moving. Closing, the banner is laid out just above the top edge and travels there while the content follows it, in less time. Both moves are the kit's FLIP, so they stay together. Change your mind mid-flight and both set off again from where they are. With reduced motion the content takes its place at once; the banner fades in, and is gone at once. The children are what gets pushed. Anything after this component in the page would jump, so wrap all of it.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `BannerPush`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BannerPushProps = {
  open: boolean
  /** What the banner says. */
  banner: React.ReactNode
  /** The content it pushes down. */
  children?: React.ReactNode
  /** Milliseconds to open. */
  duration?: number
  /** Milliseconds to close. Keep it under the opening. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out. */
  easing?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `BannerPush`: `duration = 250`, `exitDuration = 180`, `easing = "ease-out"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Open, ms): a number from 80 to 800 in steps of 10. Default 250.
- `exitDuration` (Close, ms): a number from 50 to 800 in steps of 10. Default 180.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Open**: 250ms with `ease-out`. Starts from: the banner's height above. Why: Common practice: a height opening takes 200 to 250ms on an ease-out, long enough to follow and short enough not to hold up the page.
- **Close**: 180ms with `ease-out`. Starts from: in place. Why: About 70% of the opening, as Material shortens its exits.

The same timing, written as CSS, for reference:

```css
/* CSS alone has to animate the row's height, which lays the page out
   every frame. The component moves the content with a transform. */
.banner {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 180ms ease-out;
}
.banner > * { overflow: hidden; min-height: 0; }
.banner[data-state="open"] {
  grid-template-rows: 1fr;
  transition-duration: 250ms;
}
@media (prefers-reduced-motion: reduce) {
  .banner { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The content takes its new place at once. The banner fades in over 150ms and is gone at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BannerPush {...feel} open={late} banner={ <div className="flex items-center gap-3 border-b border-border bg-accent py-2 pr-2.5 pl-5 text-sm text-accent-foreground"> <p className="min-w-0 flex-1">Room 2 is running 20 …>
```

## Keyboard and screen readers

The banner opens inside a status region that is always in the page, so it is announced. Nothing takes focus and what is focused in the content stays focused while it moves. The banner's own button is reached with Tab.

## Done when

- The file exports `BannerPush` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
