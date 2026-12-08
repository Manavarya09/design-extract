Build a React animated effect called `SpotlightCta`: "Spotlight CTA".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/spotlight-cta.json
```

It writes `components/effects/spotlight-cta.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A closing call to action: a huge two-line headline over a fine grid that only shows where a soft light follows the pointer, faint grain, and a main button that leans toward you.

## How it works

A huge two-line headline sits on a panel whose fine grid of dots or lines only shows where a soft light falls, and the light follows the pointer (it drifts on its own while no pointer is near). A faint grain sits over everything. The main button leans toward the pointer on a damped spring and settles back when it leaves. With reduced motion the light rests in the middle and the button stays put.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `SpotlightCta`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SpotlightCtaProps = {
  /** The headline. A | character starts the second line. */
  headline?: string
  /** Radius of the light that reveals the grid, in pixels. */
  radius?: number
  /** How far the main button leans toward the pointer: 0 is not at all, 1 is all the way. */
  magnet?: number
  /** The pattern the light reveals. */
  grid?: "dots" | "lines" | "none"
  /** The colour of the light and the edge highlight. Any CSS colour. */
  accent?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `SpotlightCta`: `headline = "Your next incident,|already explained."`, `radius = 360`, `magnet = 0.4`, `grid = "dots"`, `accent = "var(--primary)"`

## Settings

Each of these is a prop, with this range and default:

- `headline` (Headline (| starts line two)): text. Default "Your next incident,|already explained.".
- `radius` (Light radius, px): a number from 140 to 640 in steps of 20. Default 360.
- `magnet` (Button pull): a number from 0 to 1 in steps of 0.05. Default 0.4.
- `grid` (Grid): one of "dots", "lines", "none". Default "dots".
- `accent` (Light colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SpotlightCta {...props} className="py-10" />
<SpotlightCta {...props} />
```

## Keyboard and screen readers

A real heading, a paragraph and two ordinary links with focus rings; the light, grid and grain are decoration hidden from screen readers. The button only leans for a mouse or pen. With reduced motion the light rests in the middle and nothing moves.

## Done when

- The file exports `SpotlightCta` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
