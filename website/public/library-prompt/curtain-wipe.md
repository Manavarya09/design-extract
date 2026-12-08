Build a React animated effect called `CurtainWipe`: "Curtain wipe".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/curtain-wipe.json
```

It writes `components/effects/curtain-wipe.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A coloured sheet with a liquid edge sweeps over the box, shows the next view's title large, then leaves to uncover the new view.

## How it works

A change of view inside one box. A coloured sheet sweeps across with a curved, liquid leading edge, holds for a beat with the next view's title set large on it, then carries on out the far side behind a second curve, uncovering the new view, whose content rises into place. The sheet can be one curve, a stack of staggered bands in tints between the two accents, or a diagonal. Controlled (`active`, `onChange`) or left to its own buttons. With reduced motion the views swap at once.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `CurtainWipe`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CurtainView = {
  /** Shown large on the sheet while it covers the box, and read out when the view arrives. */
  title: string
  /** The view. Mark the parts that should rise in one after another with `data-rise`. */
  content: React.ReactNode
}

export type CurtainWipeProps = {
  /** The views to move between. */
  views?: CurtainView[]
  /** The view to show, counted from 0. Set it to control the component yourself. */
  active?: number
  /** The view shown first when `active` is not set. */
  defaultActive?: number
  /** Called with the new index when a view is asked for. */
  onChange?: (index: number) => void
  /** Seconds the sheet takes to cover the box, and again to leave it. */
  duration?: number
  /** Seconds the sheet stays over the box with the title on it. */
  hold?: number
  /** Colour of the sheet. Any CSS colour. */
  color?: string
  /** Colour of the title on the sheet. "auto" picks whichever theme ink reads best on it. */
  ink?: string
  /** Shape of the sheet: one curved edge, staggered bands, or a diagonal. */
  style?: "curve" | "bands" | "diagonal"
  /** The way the sheet travels. */
  direction?: "up" | "down" | "left" | "right"
  /** Show the previous and next buttons and the count under the box. */
  controls?: boolean
  /** Seconds between changes when it runs by itself; 0 for never. It stops for good once touched. */
  autoplay?: number
  className?: string
}
```

Defaults, when a prop is left out:

- `CurtainWipe`: `views = DEFAULT_VIEWS`, `defaultActive = 0`, `duration = 0.8`, `hold = 0.45`, `color = "var(--primary)"`, `ink = "auto"`, `direction = "up"`, `controls = true`, `autoplay = 0`

## Settings

Each of these is a prop, with this range and default:

- `style` (Sheet): one of "curve", "bands", "diagonal". Default "curve".
- `direction` (Travels): one of "up", "down", "left", "right". Default "up".
- `duration` (Sweep, seconds): a number from 0.3 to 1.6 in steps of 0.05. Default 0.8.
- `hold` (Hold, seconds): a number from 0 to 1.5 in steps of 0.05. Default 0.45.
- `color` (Sheet colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CurtainWipe {...props} views={large} controls={false} autoplay={1.1} className="w-full" />
<CurtainWipe {...props} views={small} autoplay={3} />
```

## Keyboard and screen readers

Previous and next are real buttons, and the new view's name is announced politely when it arrives; focus inside a view moves to the new view rather than being lost. The sheet and its title are decoration. With reduced motion the views swap at once and nothing runs by itself.

## Done when

- The file exports `CurtainWipe` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
