Build a React animated effect called `MagneticPull`: "Magnetic pull".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/magnetic-pull.json
```

It writes `components/effects/magnetic-pull.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A wrapper that makes a button, link or icon lean toward the pointer when it comes near, on a spring that overshoots a little and settles.

## How it works

Mark the label inside the control with data-pull-inner and it travels a little further than the shell, for depth.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `MagneticPull`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MagneticPullProps = {
  /** How far the control follows the pointer: 0 is not at all, 1 is all the way. */
  strength?: number
  /** How far outside the control the pull starts, in pixels. */
  reach?: number
  /** Spring stiffness. Higher is quicker and tighter. */
  stiffness?: number
  /** Spring damping. Lower overshoots and wobbles more. */
  damping?: number
  /** Extra travel of the element marked data-pull-inner, as a share of the shell's. */
  inner?: number
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `MagneticPull`: `strength = 0.35`, `reach = 60`, `stiffness = 180`, `damping = 14`, `inner = 0.4`

## Settings

Each of these is a prop, with this range and default:

- `strength` (Pull): a number from 0.1 to 1 in steps of 0.05. Default 0.35.
- `reach` (Reach beyond the edge, px): a number from 0 to 160 in steps of 5. Default 60.
- `stiffness` (Spring stiffness): a number from 40 to 400 in steps of 10. Default 180.
- `damping` (Spring damping): a number from 4 to 40 in steps of 1. Default 14.
- `inner` (Extra travel of the label): a number from 0 to 1 in steps of 0.05. Default 0.4.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MagneticPull {...props} reach={reach} strength={strength}>
<MagneticPull {...props}>
```

## Keyboard and screen readers

The wrapper adds nothing for a screen reader and changes nothing about the control inside: it is focused, pressed and read as before, and its focus ring moves with it. With reduced motion, and on touch, the control stays where it is.

## Done when

- The file exports `MagneticPull` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
