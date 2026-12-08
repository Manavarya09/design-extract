Build a React interface motion called `CopyConfirmed`: "Copy confirmed".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-copy-confirmed.json
```

It writes `components/motion/copy-confirmed.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A copy icon swaps to a tick on the same spot when it is pressed, and swaps back about 1.8 seconds later. Each icon shrinks, blurs and fades as it leaves.

## How it works

A copy button whose icon turns into a tick when it is pressed and back again a little under two seconds later. The two icons sit on the same spot and swap in place: the one leaving shrinks, blurs and fades while the one arriving does the opposite, as CSS transitions, so pressing again mid-swap carries on from where it is. The wait is on the kit's clock. The result is also said, politely, in a status line beside the button, and the button keeps its name. With reduced motion the icons change at once, with no shrinking or blur.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `CopyConfirmed`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CopyConfirmedProps = Omit<React.ComponentProps<"button">, "ref" | "children" | "value"> & {
  /** The text to copy. */
  value: string
  /** The button's name, such as "Copy booking link". */
  label: string
  /** What is announced once it is copied. */
  copiedLabel?: string
  onCopy?: (value: string) => void
  /** Milliseconds the tick takes to arrive. */
  duration?: number
  /** Milliseconds the copy icon takes to come back. Keep it under the arrival. */
  exitDuration?: number
  /** Milliseconds the tick stays. */
  hold?: number
  /** The size an icon shrinks to as it leaves, where 1 is full size. */
  scale?: number
  /** The curve, as CSS. */
  easing?: string
  /** Show the tick, whatever has been pressed. */
  copied?: boolean
}
```

Defaults, when a prop is left out:

- `CopyConfirmed`: `copiedLabel = "Copied"`, `duration = 200`, `exitDuration = 150`, `hold = 1800`, `scale = 0.5`, `easing = "ease-out"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Tick in, ms): a number from 60 to 800 in steps of 10. Default 200.
- `exitDuration` (Icon back, ms): a number from 40 to 800 in steps of 10. Default 150.
- `hold` (Tick stays, ms): a number from 600 to 4000 in steps of 100. Default 1800.
- `scale` (Shrinks to): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Tick in**: 200ms with `ease-out`. Starts from: opacity 0, scale $scale, blurred. Why: Common practice for swapping two icons in place: about 200ms on an ease-out, from half size with a 2px blur so the two shapes never read as one. The tick stays 1.5 to 2 seconds: long enough to notice on the way to pasting.
- **Icon back**: 150ms with `ease-out`. Why: Back in three quarters of the arrival, as Material's exits are.

The same timing, written as CSS, for reference:

```css
/* Both icons are in the button, on the same grid cell. A script sets
   data-copied on press and removes it 1800ms later. */
.copy { display: grid; place-items: center; }
.copy svg {
  grid-area: 1 / 1;
  transition: opacity 150ms ease-out, scale 150ms ease-out, filter 150ms ease-out;
}
.copy[data-copied] svg { transition-duration: 200ms; }
.copy .tick,
.copy[data-copied] .icon { opacity: 0; scale: 0.5; filter: blur(2px); }
.copy[data-copied] .tick { opacity: 1; scale: 1; filter: none; }
@media (prefers-reduced-motion: reduce) {
  .copy svg { transition: none; scale: 1 !important; filter: none !important; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The icons change at once, with no shrinking and no blur. The tick still stays for the same time.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CopyConfirmed {...feel} {...(i === 0 ? { "data-motion-trigger": "", copied: shown || undefined } : null)} value={row.value} label={…} copiedLabel={…} />
```

## Keyboard and screen readers

A native button that keeps its name ("Copy booking link") while the icon changes. The result is announced politely from a status line beside it, so a screen reader hears "Booking link copied" without losing its place. Focus stays on the button.

## Done when

- The file exports `CopyConfirmed` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
