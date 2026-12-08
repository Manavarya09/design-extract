Build a React animated effect called `LiftingTiles`: "Lifting tiles".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/lifting-tiles.json
```

It writes `components/effects/lifting-tiles.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A row of icon tiles that rise and tip back one after another, each lighting up as it lifts, while a light runs a routed line behind them.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. passed as items, the travelling light is a dashed stroke (no mask or offset path), lit state on the lifted tile, timers stop off screen, reduced motion.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `LiftingTiles`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `card`, `primary`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LiftingTile = { label: string; icon: React.ReactNode }

export type LiftingTilesProps = {
  /** The tiles: a name and a drawing for each. Two to five read best. */
  items?: LiftingTile[]
  /** Width of a tile, in pixels. */
  size?: number
  /** Seconds a tile stays lifted. */
  hold?: number
  /** Seconds between one tile coming down and the next going up. */
  rest?: number
  /** How far a tile rises, in pixels. */
  lift?: number
  /** How far a lifted tile tips back, in degrees. */
  tilt?: number
  /** Seconds the light takes to run its route. */
  run?: number
  /** Show each tile's name under it. */
  labels?: boolean
  /** Colour of the lifted tile's border and of the second travelling light. Any CSS colour. */
  color?: string
  /** Colour of the travelling light and the lamp on the lifted tile. */
  signalColor?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `LiftingTiles`: `items = DEFAULT_ITEMS`, `size = 108`, `hold = 1.2`, `rest = 0.7`, `lift = 10`, `tilt = 12`, `run = 3.5`, `labels = true`, `color = "var(--primary)"`, `signalColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `hold` (Time lifted, seconds): a number from 0.4 to 3 in steps of 0.1. Default 1.2.
- `rest` (Pause between tiles, seconds): a number from 0.1 to 2 in steps of 0.1. Default 0.7.
- `lift` (Lift, px): a number from 2 to 24 in steps of 1. Default 10.
- `tilt` (Tilt, degrees): a number from 0 to 30 in steps of 1. Default 12.
- `run` (Light's lap, seconds): a number from 1 to 8 in steps of 0.1. Default 3.5.
- `labels` (Show names): true or false. Default true.
- `color` (Colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LiftingTiles {...rest} size={…} labels={false} className="h-[28rem] w-full py-0" />
<LiftingTiles {...rest} className="h-64 py-0" />
```

## Keyboard and screen readers

The tiles are a list and each has a text name, shown or kept for screen readers only; icons and the routed line are hidden from them. Nothing needs a pointer or a key. With reduced motion the middle tile stays lifted and lit and nothing moves.

## Done when

- The file exports `LiftingTiles` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
