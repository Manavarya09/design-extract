Build a React animated effect called `SignalSwitchboard`: "Signal switchboard".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A hub with every connected tool around it on a wire. Streaks of light travel both ways, and pointing at a tool lights its wire and says what moves.

## How it works

Written by the designlang author; no third-party code. Reworked from one of our own sites. A hub in the middle with every connected tool around it on a wire. Streaks of light travel each wire both ways: one colour going in, another coming back. Pointing at a tool, or tabbing to it, lights its wire and says what moves each way. Left alone, the board tours its tools by itself. In a narrow space it becomes a hub on a spine with the tools in rows.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SwitchboardNode = {
  /** The tool's name, shown under its tile. */
  label: string
  /** Which side of the hub it sits on. */
  side?: "top" | "right" | "bottom" | "left"
  /** live: solid wire, quick streaks. beta: dotted, slower. soon: dashed, nothing moves. */
  state?: "live" | "beta" | "soon"
  /** Your own mark for the tile. Without one, a small drawn glyph is used. */
  icon?: React.ReactNode
  /** Makes the tile a link. Without it the tile is a button that pins the tool. */
  href?: string
  /** What this tool sends to the hub. */
  sends?: string
  /** What the hub sends back. */
  returns?: string
}

export type SignalSwitchboardProps = {
  /** The tools around the hub. */
  nodes?: SwitchboardNode[]
  /** What sits in the hub: your logo or mark. A drawn mark by default. */
  hub?: React.ReactNode
  /** A heading for each side. An empty string leaves one out. */
  groups?: Partial<Record<Side, string>>
  /** How fast the streaks travel. 1 is a calm default. */
  speed?: number
  /** Seconds the board spends on each tool when nobody is pointing. 0 turns the tour off. */
  tour?: number
  /** How much the wires bend, from 0 (straight) to 1. */
  bend?: number
  /** Length of a streak, as a share of its wire. */
  streak?: number
  /** Colour of what travels into the hub. Any CSS colour. */
  inColor?: string
  /** Colour of what travels back out. */
  outColor?: string
  /** Show the line underneath that says what moves each way. */
  caption?: boolean
  /** Words for the caption. */
  labels?: { into?: string; back?: string; hint?: string; live?: string; beta?: string; soon?: string }
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `streak` (Streak length): a number from 0.04 to 0.5 in steps of 0.02. Default 0.16.
- `bend` (Wire bend): a number from 0 to 1 in steps of 0.05. Default 0.7.
- `tour` (Tour, seconds per tool): a number from 0 to 6 in steps of 0.2. Default 2.6.
- `inColor` (Colour going in): a CSS colour, by default a theme variable. Default "var(--primary)".
- `outColor` (Colour coming back): a CSS colour, by default a theme variable. Default "var(--ring)".
- `caption` (Caption): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Each tool is a real button or link whose name says its status and what goes in and comes back; Tab reaches every one and Enter pins it. The wires, streaks and hub are decoration and hidden from screen readers. With reduced motion the streaks sit still on their wires and the board does not tour by itself.

## Done when

- The file exports `SignalSwitchboard` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
