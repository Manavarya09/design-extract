Build a React interface motion called `DropdownMenu`: "Dropdown menu".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-dropdown-menu.json
```

It writes `components/motion/dropdown-menu.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A menu that opens from the side it is attached to: it slides 6px away from its button and fades in, and goes back the same way in two thirds of the time.

## How it works

Two CSS transitions (translate and opacity); @starting-style gives the entrance and the kit's usePresence keeps the menu in the page until the exit has played, so it can be turned round mid-flight. With reduced motion it fades and does not slide. It is a real menu: arrow keys, Home and End, a letter jumps to the next item that starts with it, Escape closes. It is placed with plain CSS beside its button (no collision handling).

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `DropdownMenu`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `popover`, `popover-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type DropdownMenuItem = {
  id: string
  label: string
  /** Draws a line above this item. */
  separated?: boolean
  disabled?: boolean
}

export type DropdownMenuProps = {
  /** What the button shows. */
  label: React.ReactNode
  /** The button's name for screen readers, when the label is only an icon. */
  ariaLabel?: string
  items: DropdownMenuItem[]
  onSelect?: (id: string) => void
  /** Whether it is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** Which side of the button the menu sits on. It slides away from that side. */
  side?: "bottom" | "top"
  /** Which edge of the button the menu lines up with. */
  align?: "start" | "end"
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** Pixels it slides. 4 to 8 reads as "from the button"; more reads as a drop. */
  distance?: number
  /** Classes for the button. */
  buttonClassName?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `DropdownMenu`: `side = "bottom"`, `align = "start"`, `duration = 150`, `exitDuration = 100`, `easing = "cubic-bezier(0, 0, 0, 1)"`, `distance = 6`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Enter, ms): a number from 60 to 800 in steps of 10. Default 150.
- `exitDuration` (Exit, ms): a number from 40 to 800 in steps of 10. Default 100.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0, 0, 0, 1)".
- `distance` (Slide, px): a number from 0 to 32 in steps of 1. Default 6.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Enter**: 150ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, $distance px nearer the button. Why: A short slide from the attached side with a fade in 150ms is the shadcn/ui menu on Radix's data-side; the curve is Material 3 standard decelerate.
- **Exit**: 100ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 1, in place. Why: Common practice: a menu used many times a day closes in about 100ms, two thirds of its entrance, so it never holds up the choice.

The same timing, written as CSS, for reference:

```css
[role="menu"] {
  opacity: 1;
  translate: 0 0;
  transition: opacity 150ms cubic-bezier(0, 0, 0, 1), translate 150ms cubic-bezier(0, 0, 0, 1);
}
/* It starts nearer its button: higher when it hangs below, lower when above. */
[role="menu"][data-side="bottom"] { --shift: -6px; }
[role="menu"][data-side="top"] { --shift: 6px; }
@starting-style {
  [role="menu"] { opacity: 0; translate: 0 var(--shift); }
}
[role="menu"][data-state="closed"] {
  opacity: 0;
  translate: 0 var(--shift);
  transition-duration: 100ms;
}
@media (prefers-reduced-motion: reduce) {
  [role="menu"] { --shift: 0px !important; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): It fades in and out and does not slide.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<DropdownMenu {...feel} {...(i === 0 ? { open, onOpenChange: setOpen } : null)} align="end" label={Dots} ariaLabel={…} buttonClassName="size-9 px-0" items={ACTIONS} onSelect={…} />
```

## Keyboard and screen readers

A menu button and a menu. Enter, Space or the down arrow opens it on the first item and the up arrow on the last; the arrows move and wrap, Home and End jump, a letter goes to the next item starting with it, Enter chooses. Escape, Tab or a choice closes it and focus returns to the button.

## Done when

- The file exports `DropdownMenu` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
