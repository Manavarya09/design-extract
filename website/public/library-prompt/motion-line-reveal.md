Build a React interface motion called `LineReveal`: "Line reveal".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-line-reveal.json
```

It writes `components/motion/line-reveal.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A headline rises one line at a time out of a mask, each a beat after the last, on a long ease-out. It leaves faster, from the last line up.

## How it works

Each line sits in a mask exactly its own height and rises into it from below, a beat after the line above, on a long exponential ease-out: quick to appear, then a slow, soft landing. It leaves faster, sinking back under the mask from the last line up. Only translate moves, in CSS transitions, so turning it round mid-flight carries on from where each line is. You break the lines yourself, so they are the lines the reader sees. With reduced motion the lines fade and do not move.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `LineReveal`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LineRevealProps = {
  /** The headline, one entry a line. */
  lines: string[]
  /** Whether it is shown. */
  show: boolean
  as?: "h1" | "h2" | "h3" | "p"
  /** Milliseconds each line takes to rise. */
  duration?: number
  /** Milliseconds each line takes to leave. Keep it under the rise. */
  exitDuration?: number
  /** Milliseconds between one line setting off and the next. */
  stagger?: number
  /** The curve of the rise, as CSS. A long ease-out. */
  easing?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `LineReveal`: `duration = 1100`, `exitDuration = 500`, `stagger = 90`, `easing = "cubic-bezier(0.16, 1, 0.3, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Rise, ms): a number from 300 to 2400 in steps of 50. Default 1100.
- `exitDuration` (Leave, ms): a number from 150 to 1200 in steps of 50. Default 500.
- `stagger` (Between lines, ms): a number from 0 to 300 in steps of 10. Default 90.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.16, 1, 0.3, 1)".

## The feel, in numbers

It is set off by arriving on the page. Hold to these values; they are the point of the piece.

- **Each line rises**: 1100ms with `cubic-bezier(0.16, 1, 0.3, 1)`. Starts from: 125% of its height below, behind the mask. Why: Common practice on editorial and shop home pages: about a second on an exponential ease-out, long enough to be watched, which a page shows once.
- **Each line leaves**: 500ms with `cubic-bezier(0.7, 0, 0.84, 0)`. Starts from: at rest. Why: Leaving takes under half the arrival and gathers speed, so it is out of the way of what comes next.

The same timing, written as CSS, for reference:

```css
/* <h1><span class="mask"><span class="line" style="--i: 0">Objects made slowly,</span></span> ... */
.mask { display: block; overflow: hidden; padding-bottom: 0.16em; margin-bottom: -0.16em; }
.line {
  display: block;
  translate: 0 125%;
  transition: translate 500ms cubic-bezier(0.7, 0, 0.84, 0);
}
.shown .line {
  translate: 0 0;
  transition: translate 1100ms cubic-bezier(0.16, 1, 0.3, 1);
  transition-delay: calc(var(--i) * 90ms);
}
@media (prefers-reduced-motion: reduce) {
  .line { translate: none; opacity: 0; transition: opacity 150ms linear; }
  .shown .line { opacity: 1; transition: opacity 150ms linear; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It plays when it arrives; nothing else on the page moves by itself.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The lines fade in and out in 150ms, all together, and do not move.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LineReveal {...feel} show={show} lines={…} className="mt-5 font-pack-display text-[3.5rem] leading-[1.04] tracking-display" />
```

## Keyboard and screen readers

The lines are spans inside one heading, so a screen reader reads the headline as one sentence whether or not it is on screen yet. Nothing takes focus. The Replay button in the demo is a real button.

## Done when

- The file exports `LineReveal` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
