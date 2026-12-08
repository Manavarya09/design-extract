Build a React interface motion called `ToastStack`: "Toast stack".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-toast-stack.json
```

It writes `components/motion/toast-stack.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Older toasts shrink and tuck behind the newest, three showing. Point at the pile or focus it and it fans out into a list. Transforms only, on CSS transitions.

## How it works

A pile of toasts. The newest sits in front; each older one is a step smaller and a step higher, so its top edge shows behind, and only three are visible. A new toast slides in from below and the rest tuck back one step; dismiss one and the rest come forward. Point at the pile, or move focus into it, and it fans out into a list you can read, with the toasts' lifetimes paused. Every toast's place is a pair of CSS variables set from its position in the pile, moved with CSS transitions on translate and scale, so any change mid-flight carries on from where each toast is. The kit keeps a dismissed toast in the page until it has faded. With reduced motion the toasts change place at once and only fade. It sits at the bottom of its nearest positioned ancestor. Pass className="fixed" to pin it to the screen instead.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `ToastStack`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `popover`, `popover-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StackToast = { id: string; title: string; description?: string }

export type ToastStackProps = {
  /** The toasts, oldest first. */
  toasts: StackToast[]
  onDismiss: (id: string) => void
  /** Milliseconds for a toast to arrive and for the pile to rearrange. */
  duration?: number
  /** Milliseconds for a dismissed toast to leave. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Pixels each older toast shows above the one in front of it, and the gap when fanned out. */
  distance?: number
  /** How much smaller each older toast is, where 0.05 is 5%. */
  shrink?: number
  /** How many toasts show. */
  visible?: number
  /** Milliseconds a toast stays before it is dismissed by itself. 0 keeps it. */
  lifetime?: number
  /** The name of the region for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `ToastStack`: `duration = 400`, `exitDuration = 200`, `easing = "ease"`, `distance = 14`, `shrink = 0.05`, `visible = 3`, `lifetime = 4000`, `label = "Notifications"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Move, ms): a number from 100 to 1000 in steps of 10. Default 400.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease".
- `distance` (Step up, px): a number from 4 to 28 in steps of 1. Default 14.
- `shrink` (Step smaller): a number from 0 to 0.12 in steps of 0.01. Default 0.05.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Arrive and rearrange**: 400ms with `ease`. Starts from: its own height below, opacity 0. Why: Sonner's stack: 400ms on the CSS ease curve; each step back is 5% smaller and 14px higher, three visible.
- **Dismiss**: 200ms with `ease`. Starts from: in place, opacity 1. Why: Sonner removes a toast 200ms after it is dismissed; the prop is exitDuration.

The same timing, written as CSS, for reference:

```css
/* Each toast carries --i, its place counted from the newest (0),
   and when fanned out --up, the heights and gaps in front of it. */
.toast {
  position: absolute;
  inset: auto 0 0;
  transform-origin: top;
  translate: 0 calc(var(--i) * -14px);
  scale: calc(1 - var(--i) * 0.05);
  transition: translate 400ms ease, scale 400ms ease, opacity 400ms ease;
}
.toast:nth-last-child(n + 4) { opacity: 0; pointer-events: none; }
.stack:is(:hover, :focus-within) .toast { translate: 0 calc(var(--up) * -1px); scale: 1; }
@starting-style {
  .toast { translate: 0 100%; opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .toast { transition: opacity 150ms; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Toasts take their places at once; arriving, leaving and the tucked toasts' text only fade, in 150ms at most.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ToastStack {...feel} lifetime={0} toasts={toasts} onDismiss={dismiss} />
```

## Keyboard and screen readers

A named region holding a polite live list, so each new toast is announced. Nothing takes focus. Tab reaches each toast's Dismiss button, and focus inside the pile fans it out and pauses the lifetimes, as pointing does. Dismissing from the keyboard moves focus to the next toast.

## Done when

- The file exports `ToastStack` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
