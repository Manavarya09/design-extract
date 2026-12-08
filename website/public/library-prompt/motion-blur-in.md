Build a React interface motion called `BlurIn`: "Blur in".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-blur-in.json
```

It writes `components/motion/blur-in.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A patient note resolves into focus where it will be read: it fades in over 300ms while 6px of blur clears, and leaves the same way in half the time.

## How it works

Nothing travels, so it suits content that should arrive quietly where it will be read. The entrance is CSS (@starting-style); the kit's usePresence keeps the element in the page until the exit has played, and reversing mid-flight turns round from where it is. Shown from the first render, it is simply there. With reduced motion it fades and is never blurred.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `BlurIn`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BlurInProps = {
  /** Whether it is there. */
  show: boolean
  children?: React.ReactNode
  /** Milliseconds to come into focus. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Pixels of blur it starts with. 4 to 8. */
  blur?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `BlurIn`: `duration = 300`, `exitDuration = 150`, `easing = "ease-out"`, `blur = 6`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 80 to 1000 in steps of 10. Default 300.
- `exitDuration` (Exit, ms): a number from 50 to 1000 in steps of 10. Default 150.
- `blur` (Blur, px): a number from 0 to 20 in steps of 1. Default 6.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 300ms with `ease-out`. Starts from: opacity 0, blur $blur px. Why: A fade with a few pixels of blur, 6 here, is Magic UI's Blur Fade; 300ms is the large step of a duration scale, used here because nothing travels and the blur needs time to be seen clearing.
- **Exit**: 150ms with `ease-out`. Starts from: opacity 1, sharp. Why: Common practice: leave in half the time, since nobody watches a note go.

The same timing, written as CSS, for reference:

```css
/* Show and hide it with the hidden attribute. */
.note {
  transition:
    opacity 300ms ease-out,
    filter 300ms ease-out,
    display 300ms allow-discrete;
}
.note[hidden] {
  display: none;
  opacity: 0;
  filter: blur(6px);
  transition-duration: 150ms;
}
@starting-style {
  .note { opacity: 0; filter: blur(6px); }
}
@media (prefers-reduced-motion: reduce) {
  .note, .note[hidden] { filter: none; transition-duration: 150ms; }
  @starting-style {
    .note { filter: none; }
  }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It fades in and out, in 150ms at most, and is never blurred.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BlurIn {...feel} show={shown}>
```

## Keyboard and screen readers

It wraps whatever you give it and adds no role. In the demo the button says whether the note is open. While the note leaves it is hidden from screen readers. Focus stays on the button.

## Done when

- The file exports `BlurIn` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
