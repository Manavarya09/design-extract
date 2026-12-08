Build a React interface motion called `MotionSwitch`: "Switch".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-switch.json
```

It writes `components/motion/switch.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A switch whose thumb slides across on a fast spring while the track fades to its new colour. Held down, the thumb widens toward the side it is going to.

## How it works

While it is held down the thumb widens toward the side it is about to go to, so the press is answered before the release. The thumb is one layer cut to shape with clip-path and its two edges ride the spring, so pressing, sliding and changing your mind mid-slide are one continuous movement. With reduced motion the thumb is at its place at once and the colour changes with no fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `MotionSwitch`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `primary-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MotionSwitchProps = Omit<React.ComponentProps<"button">, "onChange" | "role" | "type"> & {
  /** On or off, when you hold the state yourself. */
  checked?: boolean
  /** On or off at the start, when you do not. */
  defaultChecked?: boolean
  onCheckedChange?: (checked: boolean) => void
  /** The thumb spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The thumb spring's damping. Lower overshoots more. */
  damping?: number
  /** Pixels the thumb widens by while the switch is held down. */
  stretch?: number
  /** Milliseconds the track takes to change colour. */
  duration?: number
  /** Shows the held-down look without a pointer, for demonstrations. */
  pressed?: boolean
}
```

Defaults, when a prop is left out:

- `MotionSwitch`: `defaultChecked = false`, `stiffness = 1400`, `damping = 67.3`, `stretch = 6`, `duration = 150`, `pressed = false`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 2000 in steps of 1. Default 1400.
- `damping` (Damping): a number from 4 to 100 in steps of 0.1. Default 67.3.
- `stretch` (Widens by, px): a number from 0 to 12 in steps of 1. Default 6.
- `duration` (Colour, ms): a number from 0 to 500 in steps of 10. Default 150.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Thumb**: a spring with stiffness 1400 and damping 67.3. Why: Material 3's fast spatial spring, the one for small components: stiffness 1400 at a damping ratio of 0.9.
- **Track colour**: 150ms with `ease-out`. Why: Material 3 moves colour on its fast effects spring (3800, ratio 1), which has no overshoot and settles in about 150ms; as a curve that is 150ms ease-out.

The same timing, written as CSS, for reference:

```css
/* The spring baked into linear(). It forgets its speed when it is
   interrupted; use the component for the real thing. */
.switch {
  position: relative; width: 48px; height: 28px; border-radius: 999px;
  background: var(--input);
  transition: background-color 150ms ease-out;
}
.switch[aria-checked="true"] { background: var(--primary); }
.switch .thumb {
  position: absolute; inset: 0; border-radius: inherit; background: var(--background);
  clip-path: inset(3px 23px 3px 3px round 999px);
  transition: clip-path 225ms linear(0, 0.162, 0.433, 0.662, 0.818, 0.911, 0.961, 0.986, 0.997, 1.001, 1.002, 1.001, 1);
}
.switch:active .thumb { clip-path: inset(3px calc(23px - 6px) 3px 3px round 999px); }
.switch[aria-checked="true"] .thumb { clip-path: inset(3px 3px 3px 23px round 999px); }
.switch[aria-checked="true"]:active .thumb { clip-path: inset(3px 3px 3px calc(23px - 6px) round 999px); }
@media (prefers-reduced-motion: reduce) {
  .switch, .switch .thumb { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The thumb is at its new place at once and does not widen on the way; the colours change with no fade.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MotionSwitch {...feel} aria-labelledby={…} aria-describedby={…} checked={…} pressed={…} onCheckedChange={…} />
```

## Keyboard and screen readers

A button with the switch role: it says on or off, takes its name from the text beside it, and Space or Enter flips it. Focus stays on it while the thumb moves. The thumb is decoration and hidden from screen readers.

## Done when

- The file exports `MotionSwitch` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
