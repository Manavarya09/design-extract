Build a React interface motion called `PinnedChapters`: "Pinned chapters".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-pinned-chapters.json
```

It writes `components/motion/pinned-chapters.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A picture stays pinned beside the text. As each chapter reaches the middle of the screen the picture dissolves slowly into that chapter's, easing back from a larger size.

## How it works

As each chapter of the text reaches the middle of the scrolling area, the pinned picture changes to that chapter's: the new one fades in over the old while easing back from a slightly larger size, so the change reads as a slow dissolve, not a cut. The scroll only decides which chapter is current; the dissolve itself runs on a clock, so it is the same whatever the scrolling speed. Only opacity and scale are animated. With reduced motion the pictures swap with a short fade and do not change size.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `PinnedChapters`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `muted`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Chapter = {
  id: string
  /** The pinned picture for this chapter. It should fill its frame. */
  media: React.ReactNode
  /** The chapter's text. */
  content: React.ReactNode
}

export type PinnedChaptersProps = {
  chapters: Chapter[]
  /** Milliseconds for one picture to dissolve into the next. */
  duration?: number
  /** The size the arriving picture starts at, where 1 is its own size. */
  zoom?: number
  /** The curve of the dissolve, as CSS. */
  easing?: string
  /** Told which chapter is current, should you want to show it. */
  onChapter?: (index: number) => void
  className?: string
}
```

Defaults, when a prop is left out:

- `PinnedChapters`: `duration = 900`, `zoom = 1.08`, `easing = "cubic-bezier(0.22, 1, 0.36, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Dissolve, ms): a number from 200 to 2400 in steps of 50. Default 900.
- `zoom` (Arrives at, times): a number from 1 to 1.3 in steps of 0.01. Default 1.08.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.22, 1, 0.36, 1)".

## The feel, in numbers

It is set off by scrolling. Hold to these values; they are the point of the piece.

- **Dissolve**: 900ms with `cubic-bezier(0.22, 1, 0.36, 1)`. Starts from: clear, a little larger than its own size; it goes on settling for 1.8 times as long. Why: Common practice for a pinned picture on a product story page: close to a second, long enough to read as a dissolve; the old picture stays underneath until the new one covers it, so the page's colour never shows through.

The same timing, written as CSS, for reference:

```css
/* Stack the pictures in a sticky frame; give the current one .current. */
.pinned { position: sticky; top: 2rem; overflow: hidden; }
.pinned img {
  position: absolute;
  inset: 0;
  opacity: 0;
  scale: 1.08;
  /* Leaving: wait under the next one, then go. */
  transition: opacity 900ms linear 900ms, scale 0s linear calc(900ms * 2);
}
.pinned img.current {
  z-index: 1;
  opacity: 1;
  scale: 1;
  transition: opacity 900ms cubic-bezier(0.22, 1, 0.36, 1), scale calc(900ms * 1.8) cubic-bezier(0.22, 1, 0.36, 1);
}
@media (prefers-reduced-motion: reduce) {
  .pinned img, .pinned img.current { scale: 1; transition: opacity 150ms linear; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The pictures swap with a 150ms fade and do not change size.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<PinnedChapters {...feel} chapters={STEPS.map((step, i) => ({ id: step.good.id, media: <Picture name={step.good.picture} small />, content: ( <> <p className="text-sm text-muted-foreground tabular-nums">{`0${i + 1} / …>
```

## Keyboard and screen readers

The chapters are ordinary sections, read in order. Only the current picture is exposed to screen readers. In the demo the panel is a named region with a tab stop, so the keyboard scrolls it. Nothing takes or moves focus.

## Done when

- The file exports `PinnedChapters` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
