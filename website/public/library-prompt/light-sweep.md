Build a React animated effect called `LightSweep`: "Light sweep".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/light-sweep.json
```

It writes `components/effects/light-sweep.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A band of light with a coloured fringe and a soft bloom that passes across a line of text at intervals, like light catching metal. The text stays readable.

## How it works

A soft band of light that passes across a line of text now and then, like light catching metal: a bright core with a coloured fringe on either side and a bloom around it. The text is a readable colour the whole time; the light is painted through the letters, never as a layer over them.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `LightSweep`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LightSweepProps = {
  text?: string
  /** How fast the band crosses. 1 is a little under two seconds. */
  speed?: number
  /** Seconds of rest between one sweep and the next. */
  pause?: number
  /** Width of the band, as a share of the width of the text. */
  width?: number
  /** Lean of the band, in degrees from upright. */
  angle?: number
  /** The text colour. Any CSS colour. */
  color?: string
  /**
   * The colour of the band's core. "auto" works it out from the page: on a
   * dark page the core is the full text colour over letters shaded a little
   * darker; on a light page it is a paler tint of the text colour.
   */
  band?: string
  /** The colour of the fringe on the band's leading edge. */
  lead?: string
  /** The colour of the fringe on the band's trailing edge. */
  trail?: string
  /** When it runs: over and over, or each time the text is pointed at. */
  trigger?: "repeat" | "hover"
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
  /** Used instead of `text` when given. Plain text works best. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `LightSweep`: `text = "Reminders that get read"`, `speed = 1`, `pause = 2.2`, `width = 0.4`, `angle = 20`, `color = "var(--foreground)"`, `lead = "var(--ring)"`, `trail = "var(--primary)"`, `trigger = "repeat"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Reminders that get read".
- `speed` (Speed): a number from 0.3 to 3 in steps of 0.1. Default 1.
- `pause` (Pause between sweeps, seconds): a number from 0 to 6 in steps of 0.2. Default 2.2.
- `width` (Band width): a number from 0.1 to 0.9 in steps of 0.05. Default 0.4.
- `angle` (Lean, degrees): a number from -45 to 45 in steps of 5. Default 20.
- `band` (Core colour): one of "auto", "var(--ring)", "var(--primary)". Default "auto".
- `trigger` (Runs): one of "repeat", "hover". Default "repeat".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LightSweep as="h2" className="relative text-[6.5rem] leading-[1] font-pack-display tracking-display text-balance" {...props} speed={0.75} pause={0.3} trigger="repeat" />
<LightSweep as="h2" className="mt-4 text-display font-pack-display tracking-display text-balance" {...props} />
```

## Keyboard and screen readers

The text is ordinary text, read once by a screen reader, and stays a readable colour at every moment. Nothing here takes focus. With reduced motion there is no band; the text is shown in its resting colour.

## Done when

- The file exports `LightSweep` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
