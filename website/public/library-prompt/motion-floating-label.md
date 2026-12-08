Build a React interface motion called `FloatingField`: "Floating label".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-floating-label.json
```

It writes `components/motion/floating-label.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A field's label rests where the text will go, then moves up and shrinks to three quarters when the field has focus or a value. Only translate and scale change.

## How it works

Only the label's translate and scale change, so the field never changes size and nothing around it moves. It is CSS only: the label follows the input's own :focus and :placeholder-shown, so it is right for typed, pasted and autofilled values alike. With reduced motion the label is in its new place at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `FloatingField`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `muted-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FloatingFieldProps = Omit<React.ComponentProps<"input">, "placeholder"> & {
  /** The field's name. It is the label, and what a screen reader says. */
  label: string
  /** Milliseconds the label takes to move. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
  /** The label's size when it has moved up, where 1 is its resting size. */
  scale?: number
  /** Pixels the label moves up. */
  distance?: number
}
```

Defaults, when a prop is left out:

- `FloatingField`: `duration = 150`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`, `scale = 0.75`, `distance = 12`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Duration, ms): a number from 0 to 600 in steps of 10. Default 150.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".
- `scale` (Shrinks to): a number from 0.6 to 0.9 in steps of 0.01. Default 0.75.
- `distance` (Moves up, px): a number from 8 to 16 in steps of 1. Default 12.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Label**: 150ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Material 3's text field: the label goes from body size to label size (16 to 12, a scale of 0.75) in 150ms on the standard curve.

The same timing, written as CSS, for reference:

```css
/* <div class="field"><input id="name" placeholder=" "><label for="name">Name</label></div> */
.field { position: relative; }
.field input { height: 56px; padding: 22px 14px 6px; font-size: 16px; }
.field label {
  position: absolute; left: 14px; top: 50%;
  translate: 0 -50%;
  transform-origin: left center;
  pointer-events: none;
  transition: translate 150ms cubic-bezier(0.2, 0, 0, 1), scale 150ms cubic-bezier(0.2, 0, 0, 1);
}
.field input:focus + label,
.field input:not(:placeholder-shown) + label,
.field input:autofill + label {
  translate: 0 calc(-50% - 12px);
  scale: 0.75;
}
@media (prefers-reduced-motion: reduce) {
  .field label { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The label is in its new place and size at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FloatingField {...feel} label="Patient's name" name="name" autoComplete="off" value={name} onChange={…} />
<FloatingField {...feel} label="Mobile number" name="phone" type="tel" autoComplete="off" value={phone} onChange={…} />
<FloatingField {...feel} label="Reason for the visit" name="reason" autoComplete="off" value={reason} onChange={…} />
```

## Keyboard and screen readers

A real label tied to a real input, so the field is named for screen readers and a press on the label focuses it. The label is never replaced by a placeholder, so the name stays in view while typing.

## Done when

- The file exports `FloatingField` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
