Build a React interface motion called `LoadingButton`: "Button loading".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-button-loading.json
```

It writes `components/motion/button-loading.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

While its work is under way a button's label fades out where it stands and a spinner takes its place. The button keeps its width, and the label returns when the work is done.

## How it works

A button whose label gives way to a spinner while its work is under way, and comes back when the work is done. The label never leaves the layout: it fades and shrinks a little where it stands, so the button keeps its width and nothing beside it shifts. The spinner arrives on top of it, from half size. Both are CSS transitions, so finishing early turns them round from where they are. The button stays focusable while it is busy (it is marked busy and ignores presses, it is not disabled), and a status line tells screen readers what it is doing. With reduced motion the swap is a plain fade and the turning ring is replaced by three dots that breathe in opacity.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `LoadingButton`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`, `primary-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LoadingButtonProps = Omit<React.ComponentProps<"button">, "type"> & {
  /** True while the work is under way. */
  loading?: boolean
  /** What screen readers are told while it is busy. */
  loadingLabel?: string
  /** Milliseconds the label and the spinner take to swap. */
  duration?: number
  /** The curve of the swap, as CSS. */
  easing?: string
  /** Milliseconds the spinner takes to turn once. */
  spin?: number
}
```

Defaults, when a prop is left out:

- `LoadingButton`: `loading = false`, `loadingLabel = "Working"`, `duration = 150`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `spin = 700`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Swap, ms): a number from 0 to 600 in steps of 10. Default 150.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `spin` (One turn, ms): a number from 300 to 2000 in steps of 50. Default 700.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Swap**: 150ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: label to opacity 0, scale 0.95; spinner from opacity 0, scale 0.5. Why: Common practice: a swap inside a control is a small change, so it takes 150ms, the top of Material 3's short durations, on the standard decelerate curve.
- **Spinner, one turn**: 700ms with `linear`. Why: Common practice: 0.6 to 0.8 seconds a turn at a steady rate reads as working without looking hurried.

The same timing, written as CSS, for reference:

```css
.button { position: relative; }
/* The label stays in the layout, so the width cannot change. */
.button .label, .button .spinner {
  transition: opacity 150ms cubic-bezier(0, 0, 0, 1), scale 150ms cubic-bezier(0, 0, 0, 1);
}
.button .spinner {
  position: absolute; inset: 0; display: grid; place-items: center;
  opacity: 0; scale: 0.5;
}
.button[aria-busy="true"] .label { opacity: 0; scale: 0.95; }
.button[aria-busy="true"] .spinner { opacity: 1; scale: 1; }
.button .spinner svg { animation: turn 700ms linear infinite; }
@keyframes turn { to { rotate: 1turn; } }
@keyframes breathe { 50% { opacity: 0.3; } }
@media (prefers-reduced-motion: reduce) {
  .button .label, .button .spinner { scale: 1; transition-property: opacity; }
  .button .spinner svg { animation: breathe 1200ms ease-in-out infinite; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The label and the indicator swap with a plain fade, and nothing turns: three dots breathe in opacity where the spinner would be.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LoadingButton {...feel} loading={…} loadingLabel="Moving the visit" onClick={save}>
```

## Keyboard and screen readers

A real button that stays focusable while busy: it is marked aria-busy and aria-disabled and ignores presses, so focus is never lost. A status line beside it tells screen readers what it is doing. The spinner is decoration.

## Done when

- The file exports `LoadingButton` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
