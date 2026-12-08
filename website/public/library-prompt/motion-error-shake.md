Build a React interface motion called `ShakeField`: "Error shake".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-error-shake.json
```

It writes `components/motion/error-shake.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A field shakes from side to side when its value is rejected: four swings, each smaller than the last, in about a third of a second. The message under it says what is wrong.

## How it works

The swings are worked out as one decaying wave and played as a single Web Animation through the kit, so slow motion reaches it; nothing in the layout moves. The shake only says "no". What is wrong is said by the message under the field, which is announced, and by the field's edge. With reduced motion there is no shake: the edge and the message change and that is all.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ShakeField`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ShakeFieldProps = Omit<React.ComponentProps<"input">, "ref"> & {
  /** The field's name, shown above it. */
  label: string
  /** What is wrong, in a sentence. Empty when nothing is. */
  error?: string
  /** Change this number to shake again (count the rejected attempts). */
  attempt?: number
  /** Pixels the first swing travels. */
  distance?: number
  /** Milliseconds for the whole shake. */
  duration?: number
  /** How many swings, counting each side once. */
  swings?: number
}
```

Defaults, when a prop is left out:

- `ShakeField`: `error = ""`, `attempt = 0`, `distance = 7`, `duration = 360`, `swings = 4`

## Settings

Each of these is a prop, with this range and default:

- `distance` (First swing, px): a number from 2 to 20 in steps of 1. Default 7.
- `duration` (Length, ms): a number from 150 to 900 in steps of 10. Default 360.
- `swings` (Swings): a number from 2 to 8 in steps of 1. Default 4.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Shake**: 360ms with `linear`. Why: Common practice, after the macOS login window: 3 to 4 swings starting 6 to 8px wide and over in 300 to 400ms. The clock runs straight; the dying away is in the keyframes.

The same timing, written as CSS, for reference:

```css
/* Four swings, each about half the one before. Add the class when a
   value is rejected; remove it on animationend so it can play again. */
@keyframes shake {
  0%, 100% { translate: 0; }
  12.5% { translate: calc(7px * -1); }
  37.5% { translate: calc(7px * 0.52); }
  62.5% { translate: calc(7px * -0.27); }
  87.5% { translate: calc(7px * 0.14); }
}
.field.rejected {
  animation: shake 360ms ease-in-out;
}
.field[aria-invalid="true"] {
  border-color: currentColor;
}
@media (prefers-reduced-motion: reduce) {
  .field.rejected { animation: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): No shake. The field's edge darkens and the message appears, at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ShakeField {...feel} className="mt-4" label="Mobile number" type="tel" inputMode="tel" autoComplete="off" value={value} onChange={…} error={error} attempt={attempt} />
```

## Keyboard and screen readers

A labelled input. When a value is rejected the field is marked invalid and the message under it, which the field is described by, is announced at once as an alert. Focus stays where it was. The shake carries no information the message does not.

## Done when

- The file exports `ShakeField` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
