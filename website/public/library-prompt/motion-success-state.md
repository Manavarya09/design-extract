Build a React interface motion called `SuccessButton`: "Success state".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-success-state.json
```

It writes `components/motion/success-state.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A button that says it worked: the fill changes colour, a tick draws itself beside a word, it holds for a second and a half, then returns quicker than it came. The width never changes.

## How it works

A button that turns into a confirmed state and back. Both labels sit in one grid cell, so the button is as wide as the wider one throughout. Everything is a CSS transition (the tick is a stroke-dashoffset on a path of length 1), so it can be turned round mid-flight; the hold is a timer on the kit's clock. A status line tells screen readers it worked. With reduced motion the tick is simply there and the colours change with a short fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SuccessButton`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SuccessButtonProps = Omit<React.ComponentProps<"button">, "type"> & {
  /** True from the moment the action has worked. */
  done: boolean
  /** Called with false when the hold is over. */
  onDoneChange?: (done: boolean) => void
  /** The word shown beside the tick, and told to screen readers. */
  doneLabel?: string
  /** Milliseconds the fill and the labels take to change. */
  duration?: number
  /** Milliseconds the tick takes to draw. */
  draw?: number
  /** Milliseconds the confirmed state is held. */
  hold?: number
  /** Milliseconds the way back takes. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
}
```

Defaults, when a prop is left out:

- `SuccessButton`: `doneLabel = "Done"`, `duration = 150`, `draw = 250`, `hold = 1500`, `exitDuration = 200`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Fill, ms): a number from 0 to 600 in steps of 10. Default 150.
- `draw` (Tick, ms): a number from 0 to 1000 in steps of 10. Default 250.
- `hold` (Hold, ms): a number from 600 to 4000 in steps of 100. Default 1500.
- `exitDuration` (Return, ms): a number from 0 to 600 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Fill and label**: 150ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Common practice: 150ms for a colour change inside a control, the top of Material 3's short durations, on the Material 3 standard curve.
- **Tick draws**: 250ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Common practice: 250ms is long enough to see the stroke travel and short enough to stay feedback, not a show.
- **Return**: 200ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Common practice: hold about 1.5 seconds, long enough to read one word, then return in 200ms, quicker than the 325ms it took to arrive.

The same timing, written as CSS, for reference:

```css
/* Both labels share one grid cell, so the width never changes. */
.button { display: inline-grid; transition: background-color 200ms cubic-bezier(0.2, 0, 0, 1), color 200ms cubic-bezier(0.2, 0, 0, 1); }
.button > span { grid-area: 1 / 1; transition: opacity 200ms cubic-bezier(0.2, 0, 0, 1); }
.button .done { opacity: 0; }
.button .tick path {
  stroke-dasharray: 1; stroke-dashoffset: 1; /* pathLength="1" on the path */
  transition: stroke-dashoffset 0ms 200ms;
}
.button[data-done] { background: var(--foreground); color: var(--background); transition-duration: 150ms; }
.button[data-done] > span { transition-duration: 150ms; }
.button[data-done] .label { opacity: 0; }
.button[data-done] .done { opacity: 1; }
.button[data-done] .tick path {
  stroke-dashoffset: 0;
  transition: stroke-dashoffset 250ms cubic-bezier(0.2, 0, 0, 1) calc(150ms / 2);
}
@media (prefers-reduced-motion: reduce) {
  .button .tick path { transition: none; }
}
/* Remove data-done 1500ms after setting it. */
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The colours and labels change with a fade of 150ms or less and the tick is there complete, not drawn. The hold is the same.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SuccessButton {...feel} done={done} onDoneChange={setDone} doneLabel="Sent" onClick={send}>
```

## Keyboard and screen readers

A real button that keeps focus throughout. While it is confirmed it is marked aria-disabled and ignores presses, its name is the confirmed word, and a status line tells screen readers the action worked.

## Done when

- The file exports `SuccessButton` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
