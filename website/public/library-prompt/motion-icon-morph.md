Build a React interface motion called `IconMorph`: "Icon morph".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-icon-morph.json
```

It writes `components/motion/icon-morph.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A toggle button's icon turns into a cross while its menu is open: a menu icon's bars meet and cross, or a plus turns 45 degrees. 200ms, and it turns back from wherever it is.

## How it works

A toggle button whose icon turns into a cross while what it opens is open: a menu icon's outer bars meet in the middle and turn 45 degrees each way as the middle bar fades, or a plus turns an eighth of a circle. The bars are three small elements moved with translate and rotate on one CSS transition, so toggling again mid-turn carries on from where the bars are. The button keeps its name and says whether it is open. With reduced motion the icon changes at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `IconMorph`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type IconMorphProps = Omit<React.ComponentProps<"button">, "ref" | "children"> & {
  /** Whether what the button opens is open: the icon is a cross while it is. */
  open: boolean
  onOpenChange?: (open: boolean) => void
  /** The icon it starts as. */
  icon?: "menu" | "plus"
  /** The button's name, such as "Menu". It does not change. */
  label: string
  /** Milliseconds the change takes. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
}
```

Defaults, when a prop is left out:

- `IconMorph`: `icon = "menu"`, `duration = 200`, `easing = "ease-in-out"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Length, ms): a number from 60 to 800 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-in-out".
- `icon` (Icon): one of "menu", "plus". Default "menu".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Turn**: 200ms with `ease-in-out`. Why: Common practice: 200ms on an ease-in-out, the same both ways. It eases at both ends because the icon turns on the spot: nothing arrives or leaves.

The same timing, written as CSS, for reference:

```css
/* Three bars stacked in the middle of a 16px box; the outer two start
   4.5px above and below it. */
.bar {
  transition: translate 200ms ease-in-out, rotate 200ms ease-in-out,
    opacity 200ms ease-in-out, scale 200ms ease-in-out;
}
.bar:nth-child(1) { translate: 0 -4.5px; }
.bar:nth-child(3) { translate: 0 4.5px; }
[aria-expanded="true"] .bar:nth-child(1) { translate: 0; rotate: 45deg; }
[aria-expanded="true"] .bar:nth-child(2) { opacity: 0; scale: 0 1; }
[aria-expanded="true"] .bar:nth-child(3) { translate: 0; rotate: -45deg; }
/* A plus: two bars, one turned 90deg; open adds 45deg to each. */
@media (prefers-reduced-motion: reduce) {
  .bar { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The icon changes to the cross, and back, at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<IconMorph {...feel} data-motion-trigger="" open={open} onOpenChange={setOpen} label={…} aria-controls="harbor-menu" />
```

## Keyboard and screen readers

A native button that keeps one name ("Menu") and says whether it is expanded, so a screen reader hears the state and not the picture. Enter and Space toggle it. The icon is hidden from screen readers.

## Done when

- The file exports `IconMorph` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
