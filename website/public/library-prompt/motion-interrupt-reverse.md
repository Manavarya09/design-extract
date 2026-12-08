Build a React interface motion called `InterruptReverse`: "Interrupt and reverse".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-interrupt-reverse.json
```

It writes `components/motion/interrupt-reverse.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card sent across turns round mid-flight when it is sent back, carrying its speed into the turn. Beside it: a CSS transition, and keyframes that restart.

## How it works

Something that travels from one end of a lane to the other, and what it does when the person changes their mind half way. In "spring" mode it is a real spring from the kit: sent back mid-flight it carries on a little the way it was going, slows, and turns, because it keeps its speed. The other two modes are there to set beside it. "transition" is the same spring baked into a CSS linear() easing: it turns from where it is, but from a standstill. "restart" is a keyframe animation: it jumps to the far end and plays the whole way back. Only translate is animated. With reduced motion all three are simply at the other end.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `InterruptReverse`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The theme has `background`, `foreground`, `card`, `muted`, `primary`, `accent`, `border`, `input` and `ring`, each with a `-foreground` where text sits on it. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type InterruptReverseProps = {
  /** Whether the thing is at the far end of its lane. */
  on: boolean
  /** How it is moved. "spring" is the one to use; the others are for comparison. */
  mode?: "spring" | "transition" | "restart"
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** What travels. */
  children: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `InterruptReverse`: `mode = "spring"`, `stiffness = 439`, `damping = 36`

## Settings

Each of these is a prop, with this range and default:

- `stiffness` (Stiffness): a number from 50 to 1500 in steps of 1. Default 439.
- `damping` (Damping): a number from 4 to 80 in steps of 0.5. Default 36.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Travel**: a spring with stiffness 439 and damping 36. Why: Apple's snappy spring (bounce 0.15) at 0.3 seconds, as stiffness and damping. Carrying the speed into a reversal is the rule from Apple's fluid interfaces guidance.

The same timing, written as CSS, for reference:

```css
/* The second lane: the spring baked into linear(). It reverses from
   where it is, but a transition has no memory of speed, so the turn
   starts from a standstill. Use a real spring where that shows. */
.card {
  transition: translate 425ms linear(0, 0.071, 0.221, 0.392, 0.551, 0.684, 0.788, 0.865, 0.919, 0.955, 0.978, 0.992, 1, 1.004, 1.005, 1.005, 1.004, 1.004, 1.003, 1.002, 1.001, 1);
}
.card[data-on] { translate: var(--travel) 0; }
@media (prefers-reduced-motion: reduce) {
  .card { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): All three cards are at the other end at once, with no movement.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<InterruptReverse {...feel} on={on} mode={lane.mode} className="rounded-card border border-dashed border-border bg-background p-1.5">
```

## Keyboard and screen readers

The motion is set off by an ordinary button that says whether it is pressed; Enter or Space reverses it mid-flight just as a click does. Focus stays on the button. The cards are in the page in the same order wherever they are drawn.

## Done when

- The file exports `InterruptReverse` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
