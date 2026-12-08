Build a React interface motion called `EaseOut`: "Ease out".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-ease-out.json
```

It writes `components/motion/ease-out.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The curve for anything arriving or answering the user: it sets off at full speed and slows to a stop. Shown on a marker and on a toast that rises into place.

## How it works

A wrapper for anything that arrives or answers the user. While `show` is false its children wait a little way off; when it turns true they travel home on an ease-out curve: fast at once, so the answer is felt on the same frame, then slowing to a stop. It is one CSS transition on translate and opacity, so turning `show` off mid-flight turns the children round from where they are. They leave on the same curve in three quarters of the time. With reduced motion nothing travels: a fading wrapper fades in place in 150ms or less, and one that does not fade is simply there.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `EaseOut`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type EaseOutProps = {
  /** True: the children are home. False: they wait `distance` away. */
  show: boolean
  /** Milliseconds to arrive. 150 to 250 suits most interface. */
  duration?: number
  /** Milliseconds to leave. Three quarters of the arrival unless you say. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** How far off the children wait: pixels, or any CSS length. */
  distance?: number | string
  /** The direction of travel. */
  axis?: "x" | "y"
  /** Fade as well as travel, and be hidden while away. */
  fade?: boolean
  children?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `EaseOut`: `duration = 200`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `distance = 16`, `axis = "y"`, `fade = true`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Duration, ms): a number from 80 to 800 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `distance` (Toast travels, px): a number from 0 to 48 in steps of 1. Default 16.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Arrive**: 200ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, $distance pixels lower. Why: Material 3 standard decelerate at 200ms, the longest of Material's short durations; 150 to 250ms is the usual range for an arrival.

The same timing, written as CSS, for reference:

```css
.arrives {
  transition:
    translate 200ms cubic-bezier(0, 0, 0, 1),
    opacity 200ms cubic-bezier(0, 0, 0, 1);
}
.arrives[data-state="away"] {
  opacity: 0;
  translate: 0 16px;
}
@media (prefers-reduced-motion: reduce) {
  .arrives[data-state] {
    translate: none;
    transition: opacity 150ms linear;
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

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing travels. The toast fades in where it rests in 150ms or less, and the marker is at its new end at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<EaseOut {...feel} show={sent} fade={false} axis="x" distance="calc(100% + 10px - 100cqw)" className="absolute top-[5px] right-[5px] size-7 rounded-full bg-primary" />
<EaseOut {...feel} show={sent}>
```

## Keyboard and screen readers

The motion is decoration. The button is a real button and keeps focus while things move; the toast's words are also sent to a polite status region, so a screen reader hears them once.

## Done when

- The file exports `EaseOut` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
