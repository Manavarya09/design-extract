Build a React interface motion called `Spinner`: "Spinner".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-spinner.json
```

It writes `components/motion/spinner.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A small turning ring for short waits that holds back for 200ms before it fades in, so an answer that arrives quickly shows no spinner at all.

## How it works

The wait is a transition-delay on its opacity: if the answer arrives inside the delay the transition is turned round before anything was painted, so a fast answer shows nothing at all, and a slow one gets a spinner that fades in. It leaves in two thirds of the time it took to arrive and stops turning only once it is out of sight. Screen readers are told it is loading after the same delay, through a status region that is always in the page. With reduced motion nothing turns: three dots breathe in opacity instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `Spinner`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SpinnerProps = Omit<React.ComponentProps<"span">, "children"> & {
  /** True while the wait is on. */
  loading: boolean
  /** Milliseconds to hold back before showing. A wait shorter than this shows nothing. */
  delay?: number
  /** Milliseconds the fade in takes, once the delay is over. */
  duration?: number
  /** Milliseconds one turn takes. */
  spin?: number
  /** What screen readers are told once it shows. */
  label?: string
}
```

Defaults, when a prop is left out:

- `Spinner`: `delay = 200`, `duration = 150`, `spin = 700`, `label = "Loading"`

## Settings

Each of these is a prop, with this range and default:

- `delay` (Holds back, ms): a number from 0 to 1000 in steps of 10. Default 200.
- `duration` (Fade in, ms): a number from 0 to 600 in steps of 10. Default 150.
- `spin` (One turn, ms): a number from 300 to 2000 in steps of 50. Default 700.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Fade in**: 150ms with `ease-out`. Why: Common practice: hold back 150 to 300ms, because a wait that short reads as instant and a spinner that blinks on and off makes it feel slower.
- **One turn**: 700ms with `linear`. Why: Common practice: 0.6 to 0.8 seconds a turn at a steady rate.

The same timing, written as CSS, for reference:

```css
.spinner {
  opacity: 0;
  transition: opacity calc(150ms * 0.66) ease-out;
  animation: turn 700ms linear infinite;
}
/* The delay is on the way in only. An answer that arrives inside it
   turns the transition round before anything was painted. */
.spinner[data-loading] {
  opacity: 1;
  transition: opacity 150ms ease-out 200ms;
}
@keyframes turn { to { rotate: 1turn; } }
@keyframes breathe { 50% { opacity: 0.3; } }
@media (prefers-reduced-motion: reduce) {
  .spinner { animation: none; }
  .spinner[data-loading] { animation: breathe 1200ms ease-in-out infinite 200ms; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing turns. After the same delay three dots fade in and breathe in opacity, and fade out when the answer arrives.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<Spinner {...feel} loading={…} label={…} className="col-start-1 row-start-1" {...(i === 1 ? { "data-motion-track": "" } : null)} />
```

## Keyboard and screen readers

A status region that is always in the page: once the delay has passed it tells screen readers what is loading, and a fast answer is never announced. The ring is decoration. It takes no focus.

## Done when

- The file exports `Spinner` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
