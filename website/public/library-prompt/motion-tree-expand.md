Build a React interface motion called `TreeExpand`: "Tree expand".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-tree-expand.json
```

It writes `components/motion/tree-expand.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A branch of a tree opens under its parent: its rows are wiped in from the top, the rows below glide down and the caret turns a quarter. From the keyboard it is instant.

## How it works

A tree whose branches open under their parent. Open a branch and its rows take their place in the layout at once: they are wiped in from the top with clip-path while they fade, the rows below are put back where they were with a transform and travel down on the same clock (FLIP, through the kit), and the caret turns a quarter. No height is animated. Close it mid-flight and everything turns round from where it is. It is the WAI-ARIA tree: one tab stop, the arrow keys move and open and close, Home and End jump, Enter or Space toggles, and a typed letter goes to the next row that starts with it. A branch opened from the keyboard is simply open, with no motion: somebody stepping through a tree with the arrow keys should never wait for it. With reduced motion every branch opens and closes at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `TreeExpand`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `muted-foreground`, `accent`, `accent-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TreeNode = {
  id: string
  label: string
  /** Something small at the end of the row, such as a count or a time. */
  detail?: React.ReactNode
  children?: TreeNode[]
}

export type TreeExpandProps = {
  nodes: TreeNode[]
  /** The ids of the open branches, when you hold the state yourself. */
  expanded?: string[]
  onExpandedChange?: (ids: string[]) => void
  /** The branches that start open, when you do not. */
  defaultExpanded?: string[]
  /** Called when a row with no children is chosen. */
  onAction?: (id: string) => void
  /** Milliseconds for a branch to open or close. */
  duration?: number
  /** The curve, as CSS. One for things that move and stay. */
  easing?: string
  /** The name of the tree for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `TreeExpand`: `defaultExpanded = []`, `duration = 180`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Duration, ms): a number from 80 to 800 in steps of 10. Default 180.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Branch opens**: 180ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: 150 to 200ms is common practice for a disclosure this small; Material's short durations end at 200ms. The curve is Material 3 standard. Opened from the keyboard it does not animate at all: that is done too often to wait for.
- **Caret turns**: 150ms with `ease-out`. Why: Common practice: a quarter turn in 150ms, a little ahead of the rows so it reads as the cause.

The same timing, written as CSS, for reference:

```css
/* CSS alone has to animate the branch's height. A grid row from 0fr to
   1fr does it without knowing the height; the component avoids it with FLIP. */
.branch {
  display: grid;
  grid-template-rows: 0fr;
  transition: grid-template-rows 180ms cubic-bezier(0.2, 0, 0, 1);
}
.branch > * { overflow: hidden; min-height: 0; }
[aria-expanded="true"] > .branch { grid-template-rows: 1fr; }
.caret { transition: rotate 150ms ease-out; }
[aria-expanded="true"] > .row .caret { rotate: 90deg; }
/* Opened from the keyboard: no motion. Set data-instant from the key handler. */
[data-instant] .branch, [data-instant] .caret { transition: none; }
@media (prefers-reduced-motion: reduce) {
  .branch, .caret { transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): A branch opens and closes at once, and the caret turns at once.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TreeExpand {...feel} nodes={ROOMS} expanded={open} onExpandedChange={setOpen} label="Rooms and their visits today" className="min-h-[23.25rem] rounded-card border border-border bg-card p-1.5 text-card-foreground" />
```

## Keyboard and screen readers

The WAI-ARIA tree: one tab stop; Up and Down move, Right opens a branch or steps into it, Left closes it or goes to its parent, Home and End jump, Enter or Space toggles, a letter finds the next row that starts with it. Each row says its level, place and whether it is open.

## Done when

- The file exports `TreeExpand` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
