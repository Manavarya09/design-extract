Build a React interface motion called `LongPress`: "Long press".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-long-press.json
```

It writes `components/motion/long-press.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A row swells to 1.03 and tints while it is held; after 400ms its menu pops beside it. Let go early and it settles back with no menu.

## How it works

A row that answers a held press. While it is held it swells a little and tints, slowly, which says both "I have you" and "keep going"; when the swell arrives its menu pops beside it, and the row stays raised for as long as the menu is open. CSS only: the swell and tint are transitions, and the hold is timed by one more transition, on an empty layer, that runs only while the row is held; the menu opens when it ends. So nothing is timed in script, slow motion reaches the hold, and a release turns it round from where it is. Holding the row again while its menu is open closes it and starts over. The menu arrives with @starting-style and the kit's usePresence keeps it in the page while it leaves. A hold is never the only way: the Menu key, Shift F10 or a right click open the same menu at once, with no swell, and a plain click or Enter still does the row's own action. With reduced motion nothing swells: the tint alone fades in over the hold, and the menu fades.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `LongPress`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `popover`, `popover-foreground`, `accent`, `accent-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LongPressItem = { id: string; label: string }

export type LongPressProps = Omit<React.ComponentProps<"button">, "ref" | "onSelect"> & {
  /** What the menu offers. */
  items: LongPressItem[]
  onSelect?: (id: string) => void
  /** The menu's name, for screen readers. */
  menuLabel?: string
  /** Milliseconds the row must be held before the menu opens. */
  duration?: number
  /** Milliseconds it takes to settle back when let go early. */
  exitDuration?: number
  /** How large the row swells while held: 1.03 is three percent. */
  scale?: number
  /** Show it held, whatever the pointer is doing. */
  held?: boolean
  /** Whether the menu is open, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
}
```

Defaults, when a prop is left out:

- `LongPress`: `menuLabel = "Actions"`, `duration = 400`, `exitDuration = 150`, `scale = 1.03`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Hold, ms): a number from 200 to 1000 in steps of 10. Default 400.
- `exitDuration` (Let go, ms): a number from 50 to 400 in steps of 10. Default 150.
- `scale` (Swells to): a number from 1 to 1.1 in steps of 0.005. Default 1.03.

## The feel, in numbers

It is set off by holding it down. Hold to these values; they are the point of the piece.

- **Swell while held**: 400ms with `ease-out`. Starts from: scale 1, no tint. Why: The iOS context menu: the item lifts a little while held and the menu follows. Common practice puts the hold at 300 to 500ms, long enough not to fire on a slow tap, short enough not to feel stuck; 1.03 is a swell that is seen without moving the row's neighbours.
- **Let go early**: 150ms with `ease-out`. Starts from: wherever the swell had got to. Why: Common practice: a release is answered in about 150ms.
- **Menu**: 150ms with `cubic-bezier(0, 0, 0, 1)`. Starts from: opacity 0, scale 0.95, from its top left corner. Why: 150ms from 95% is the shadcn/ui menu; the curve is Material 3 standard decelerate. It leaves in 100ms.

The same timing, written as CSS, for reference:

```css
.row {
  transition: scale 150ms ease-out;
  touch-action: manipulation;
  user-select: none;
}
.row::before {
  content: "";
  position: absolute;
  inset: 0;
  background: var(--accent);
  opacity: 0;
  transition: opacity 150ms ease-out;
}
.row[data-pressed] { scale: 1.03; transition-duration: 400ms; }
.row[data-pressed]::before { opacity: 1; transition-duration: 400ms; }
/* script: set data-pressed on pointerdown and clear it on pointerup;
   open the menu on transitionend while it is still pressed. */
@media (prefers-reduced-motion: reduce) {
  .row, .row[data-pressed] { scale: 1; transition: none; }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Nothing swells. The tint fades in over the hold, so there is still a sign that holding is doing something, and the menu fades in and out without growing.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LongPress {...feel} {...(i === 0 ? { "data-motion-trigger": "", held, open, onOpenChange: (next: boolean) => { setOpen(next); setHeld(false) } } : null)} items={ACTIONS} menuLabel={…} onSelect={…} onClick={…} classNa…>
```

## Keyboard and screen readers

The row is a button that says it has a menu and whether it is open. A plain click or Enter does the row's own action; the Menu key, Shift F10 or a right click open the menu at once, with focus on its first item. Arrow keys, Home and End move in the menu, Escape closes it and returns focus to the row.

## Done when

- The file exports `LongPress` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
