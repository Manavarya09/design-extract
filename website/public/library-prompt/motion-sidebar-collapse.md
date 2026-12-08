Build a React interface motion called `SidebarCollapse`: "Sidebar collapse".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/motion-sidebar-collapse.json
```

It writes `components/motion/sidebar-collapse.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A sidebar narrows to a rail of icons and the content beside it takes the space. The labels fade out in the first 100ms and the icons stay where they are.

## How it works

An app sidebar that narrows to a rail of icons and opens again. The labels fade out in the first 100ms, before the edge reaches them, and fade back in once there is room; the icons never move. This one animates a layout property on purpose (the meta file says "layout": true): the sidebar's width. The content beside it has to reflow as it gains the space, with text wrapping again and whatever is right-aligned staying at the right edge, and a transform cannot do that without stretching or sliding things that should stay still. It is one CSS transition, so pressing the button again mid-flight turns it round from where it is. With reduced motion the width changes at once and the labels fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- The file exports `SidebarCollapse`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SidebarItem = { id: string; label: string; icon: React.ReactNode }

export type SidebarCollapseProps = {
  items: SidebarItem[]
  /** The current item's id. */
  current?: string
  onSelect?: (id: string) => void
  /** Whether it is narrowed to icons, when you hold the state yourself. */
  collapsed?: boolean
  /** Narrowed at the start, when you do not. */
  defaultCollapsed?: boolean
  onCollapsedChange?: (collapsed: boolean) => void
  /** What sits beside the sidebar. */
  children: React.ReactNode
  /** Milliseconds the width takes. */
  duration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Milliseconds the labels take to fade out. */
  labelFade?: number
  /** The open width, in rem. */
  width?: number
  /** The name of the navigation for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SidebarCollapse`: `defaultCollapsed = false`, `duration = 220`, `easing = "cubic-bezier(0.2, 0, 0, 1)"`, `labelFade = 100`, `width = 11`, `label = "Main"`

## Settings

Each of these is a prop, with this range and default:

- `duration` (Width, ms): a number from 80 to 800 in steps of 10. Default 220.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "cubic-bezier(0.2, 0, 0, 1)".
- `labelFade` (Labels out, ms): a number from 0 to 400 in steps of 10. Default 100.

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Width**: 220ms with `cubic-bezier(0.2, 0, 0, 1)`. Why: Common practice for a sidebar: its width in 200 to 250ms, long enough to follow the content moving over and short enough for something used many times a day. The curve is Material 3 standard.
- **Labels out**: 100ms with `linear`. Why: Common practice: the labels are gone in the first 100ms, before the edge reaches them, so no word is seen cut in half; they come back over the second half of the opening.

The same timing, written as CSS, for reference:

```css
.sidebar {
  width: 11rem;
  overflow: hidden;
  transition: width 220ms cubic-bezier(0.2, 0, 0, 1);
}
.sidebar.is-collapsed { width: 3.5rem; }
.sidebar .label {
  white-space: nowrap;
  /* back in over the second half of the opening */
  transition: opacity calc(220ms / 2) linear calc(220ms / 2);
}
.sidebar.is-collapsed .label {
  opacity: 0;
  transition: opacity 100ms linear;
}
@media (prefers-reduced-motion: reduce) {
  .sidebar { transition: none; }
  .sidebar .label { transition: opacity 100ms linear; }
}
```

## Motion rules

- This one is about layout, so it may animate size; keep everything else to transform, opacity, filter and clip-path.
- It can be reversed at any moment: turning it round mid-flight carries on from where it is, with no jump and no restart.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): The width changes at once; the labels fade in or out in 100ms.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SidebarCollapse {...feel} items={ITEMS} current={current} onSelect={setCurrent} collapsed={collapsed} onCollapsedChange={setCollapsed} label="Harbor">
```

## Keyboard and screen readers

The button says whether the sidebar is expanded, and Enter or Space toggles it; focus stays on it. Each item keeps its name when only its icon shows, and the current one is marked as the current page.

## Done when

- The file exports `SidebarCollapse` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
