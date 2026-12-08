Build a React interface motion called `NestedDialog`: "Nested dialog".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-nested-dialog.json
```

It writes `components/motion/nested-dialog.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

When a second dialog opens from inside the first, the first steps back: it shrinks to 96%, moves up 16px and is dimmed. It steps forward again, faster, when the second closes.

## How it works

A dialog that steps back when another opens from inside it: it shrinks a little, moves up, and is dimmed by the new dialog's scrim, so the two read as a stack. Each dialog is the browser's own <dialog>; one opened inside another tells its parent through React context, and the parent's panel answers with a CSS transition on scale and translate, which turns round mid-flight. The dialog's own entrance and exit are a fade from 95%, as in the plain dialog. With reduced motion nothing moves: the first dialog is only dimmed.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `NestedDialog`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `popover`, `popover-foreground`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type NestedDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The dialog's name, shown as its heading. */
  title: string
  /** The body. Put the next NestedDialog in here too. */
  children?: React.ReactNode
  /** Buttons, shown at the foot. */
  footer?: React.ReactNode
  /** False shows it in the page where it is written, without a scrim or a focus trap. */
  modal?: boolean
  /** Milliseconds to step back when a dialog opens over it. */
  duration?: number
  /** Milliseconds to step forward again. Keep it under the step back. */
  exitDuration?: number
  /** The curve of the step, as CSS. */
  easing?: string
  /** The size it steps back to, where 1 is full size. */
  scale?: number
  /** Pixels it moves up as it steps back. */
  distance?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `NestedDialog`: `modal = true`, `duration = 250`, `exitDuration = 200`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`, `scale = 0.96`, `distance = 16`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Step back, ms): a number from 80 to 800 in steps of 10. Default 250.
- `exitDuration` (Step forward, ms): a number from 60 to 800 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".
- `scale` (Steps back to): a number from 0.8 to 1 in steps of 0.01. Default 0.96.
- `distance` (Moves up, px): a number from 0 to 48 in steps of 1. Default 16.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Step back**: 250ms with `cubic-bezier(0.2, 0, 0, 1)`. Starts from: scale 1, in place. Why: The 16px displacement is Vaul's for nested drawers and 96% is Base UI's nested dialog example; 250ms on Material 3's standard curve, the one for things that stay on screen.
- **Step forward**: 200ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Coming back takes about four fifths of stepping back, as Material's exits do.

The same timing, written as CSS, for reference:

```css
/* Set data-covered on the first dialog while another is open over it
   (or use :has(dialog[open]) when the second is written inside it). */
dialog {
  transition: scale 200ms cubic-bezier(0.2, 0, 0, 1), translate 200ms cubic-bezier(0.2, 0, 0, 1);
}
dialog[data-covered] {
  scale: 0.96;
  translate: 0 -16px;
  transition-duration: 250ms;
}
/* The second dialog's scrim is what dims the first. */
dialog[data-nested]::backdrop { background: color-mix(in srgb, var(--background) 50%, transparent); }
@media (prefers-reduced-motion: reduce) {
  dialog[data-covered] { scale: 1; translate: 0 0; transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The first dialog does not move or shrink; it is only dimmed by the second's scrim. The second fades in.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<NestedDialog {...feel} modal={false} open onOpenChange={…} title={…} footer={…}>
<NestedDialog {...feel} open={asking} onOpenChange={ask} title={…} className={…} footer={ <> <button type="button" className={BTN_QUIET} onClick={…}> Not now </button> <button type="button" className={BTN} onClick={…}…>
```

## Keyboard and screen readers

Each is a native dialog named by its heading. The second is modal: focus moves into it, Tab stays inside, and the first cannot be reached while it is open. Escape closes only the top one and focus returns to the button that opened it.

## Done when

- The file exports `NestedDialog` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
