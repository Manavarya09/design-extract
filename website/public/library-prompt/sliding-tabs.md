Build a React animated effect called `SlidingTabs`: "Sliding tabs".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/sliding-tabs.json
```

It writes `components/effects/sliding-tabs.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Tabs whose marker stretches from the old tab to the new one and settles, with a lighter marker that follows the pointer and panels that cross-fade.

## How it works

A tab list whose selection marker travels from the old tab to the new one: its front edge leaves first and its back edge catches up, so it stretches in the direction of travel and then settles. A lighter marker follows the pointer, and the panels cross-fade a few pixels in the same direction.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `SlidingTabs`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SlidingTab = {
  /** The words on the tab. */
  label: string
  /** What the tab's panel shows. */
  content: React.ReactNode
}

export type SlidingTabsProps = {
  /** The tabs, in order. */
  tabs?: SlidingTab[]
  /** The selected tab's position, when you hold the state yourself. */
  value?: number
  /** The tab selected at the start, when you do not. */
  defaultValue?: number
  /** Called with the new position when the selection changes. */
  onValueChange?: (index: number) => void
  /** The marker: a filled chip, a bar beneath, or a raised thumb in a tray. */
  variant?: "pill" | "underline" | "segment"
  /** Seconds the marker takes to travel. */
  duration?: number
  /** How far the back edge lags behind the front, from 0 (none) to 1. */
  stretch?: number
  /** Show the lighter marker that follows the pointer. */
  hover?: boolean
  /** Cross-fade and slide the panels. */
  panelMotion?: boolean
  /** Step through the tabs unaided until someone uses them. Never moves focus. */
  autoplay?: boolean
  /** The name of the tab list for screen readers. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SlidingTabs`: `tabs = DEFAULT_TABS`, `defaultValue = 0`, `variant = "pill"`, `duration = 0.5`, `stretch = 0.5`, `hover = true`, `panelMotion = true`, `autoplay = false`, `label = "Sections"`

## Settings

Each of these is a prop, with this range and default:

- `variant` (Marker): one of "pill", "underline", "segment". Default "pill".
- `duration` (Duration, seconds): a number from 0.15 to 1.5 in steps of 0.05. Default 0.5.
- `stretch` (Stretch): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `hover` (Marker under the pointer): true or false. Default true.
- `panelMotion` (Panels slide and fade): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SlidingTabs {...rest} tabs={TABS} label="Harbor features" autoplay />
```

## Keyboard and screen readers

A real tab list: one tab stop, Left and Right move and select, Home and End jump to the ends, and each panel is named by its tab. The markers are decoration and hidden from screen readers. With reduced motion the marker jumps and the panels change at once.

## Done when

- The file exports `SlidingTabs` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
