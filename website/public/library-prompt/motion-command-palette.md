Build a React interface motion called `CommandPalette`: "Command palette".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-command-palette.json
```

It writes `components/motion/command-palette.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A palette that appears in 150ms from 98% of its size. As you type, the results change at once and the panel's height follows them on a fast spring, using transforms only.

## How it works

A palette on the browser's own modal <dialog>. It appears almost at once: a short fade from 98% of its size on a curve that does most of its work in the first frames, and it leaves faster (CSS only: @starting-style for the entrance, allow-discrete on display and overlay for the exit, so closing mid-entrance turns it round). As you type, the list is replaced at once and the panel's height follows it on a spring: the panel is put back to the height it had with a transform and released (FLIP through the kit), with its contents scaled the other way so the text keeps its shape. Type again mid-flight and it sets off from the height it has, at the speed it has. No layout property is animated. With reduced motion it fades, and the height changes at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `CommandPalette`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `input`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Command = {
  id: string
  label: string
  /** A word on the right, such as the section it belongs to. */
  hint?: string
  /** Other words that should find it. */
  keywords?: string
}

export type CommandPaletteProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  commands: Command[]
  onSelect?: (id: string) => void
  /** What has been typed, when you hold it yourself. */
  query?: string
  onQueryChange?: (query: string) => void
  /** The input's name and placeholder. */
  label?: string
  /** Opens and closes on Ctrl K or Command K. */
  shortcut?: boolean
  /** Milliseconds to appear. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The size it appears from, where 1 is full size. */
  scale?: number
  /** The stiffness of the spring the height follows the results on. */
  stiffness?: number
  /** Its damping. At about 2 x the square root of the stiffness it does not overshoot. */
  damping?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `CommandPalette`: `label = "Search or run a command"`, `shortcut = true`, `duration = 150`, `exitDuration = 100`, `scale = 0.98`, `stiffness = 1400`, `damping = 67`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Appear, ms): a number from 40 to 600 in steps of 10. Default 150.
- `exitDuration` (Leave, ms): a number from 30 to 600 in steps of 10. Default 100.
- `scale` (Appears from): a number from 0.8 to 1 in steps of 0.01. Default 0.98.
- `stiffness` (Height stiffness): a number from 100 to 2000 in steps of 10. Default 1400.
- `damping` (Height damping): a number from 8 to 100 in steps of 0.5. Default 67.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Appear**: 150ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, scale $scale. Why: Common practice for palettes (cmdk-based ones such as shadcn/ui's): 100 to 150ms from 98%, because it is opened many times a day; the curve is Material 3 standard decelerate, which is most of the way there in 30ms.
- **Leave**: 100ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 1, scale 1. Why: Exit in about two thirds of the entrance, as Material's dialogs do.
- **Height**: a spring with stiffness 1400 and damping 67. Why: Material 3 fast spatial spring (1400, ratio 0.9): it settles in about the 150ms cmdk palettes give the height, and keeps its speed when you type again.

The same timing, written as CSS, for reference:

```css
/* The list sets --list-height (a ResizeObserver on its contents writes it).
   This animates height, a layout property; the component uses transforms. */
.palette-list {
  height: var(--list-height);
  overflow: clip;
  transition: height 233ms linear(0, 0.172, 0.454, 0.685, 0.837, 0.925, 0.97, 0.991, 0.999, 1.001, 1.002, 1.001, 1);
}
dialog.palette {
  opacity: 0;
  scale: 0.98;
  transition: opacity 100ms cubic-bezier(0, 0, 0, 1), scale 100ms cubic-bezier(0, 0, 0, 1),
    overlay 100ms allow-discrete, display 100ms allow-discrete;
}
dialog.palette[open] { opacity: 1; scale: 1; transition-duration: 150ms; }
@starting-style {
  dialog.palette[open] { opacity: 0; scale: 0.98; }
}
@media (prefers-reduced-motion: reduce) {
  dialog.palette, dialog.palette[open] { scale: 1; }
  .palette-list { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It fades in and out without growing, and the height changes at once with the results.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CommandPalette {...feel} open={open} onOpenChange={…} commands={COMMANDS} query={query} onQueryChange={…} onSelect={setRan} className={…} />
```

## Keyboard and screen readers

A native modal dialog holding a combobox: focus goes to the input, the up and down arrows move through the results (announced through aria-activedescendant), Enter runs one, Escape closes and focus returns to where it was. Ctrl K or Command K opens it from anywhere.

## Done when

- The file exports `CommandPalette` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
