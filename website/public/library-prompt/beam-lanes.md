Build a React animated effect called `BeamLanes`: "Beam lanes".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/beam-lanes.json
```

It writes `components/effects/beam-lanes.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A background of fine lanes that fan out wide and gather into one bright beam, with pulses of light running along them and their tails behind.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. dependency), colours from theme variables, the bundle leans to the pointer, seeded start, a still frame for reduced motion, pauses off screen.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `BeamLanes`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type BeamLanesProps = {
  /** How many lanes fan out of the beam. */
  lines?: number
  /** How many pulses of light travel along them. */
  signals?: number
  /** How fast the pulses travel: 1 is the designed pace. */
  speed?: number
  /** How tall the fan is at its open end, as a share of the height. */
  spread?: number
  /** Where the lanes meet, from 0 (left edge) to 1 (right edge). */
  focus?: number
  /** How much the lanes sway. 0 holds them still. */
  wave?: number
  /** Length of the tail behind each pulse, from 0 to 1. */
  trail?: number
  /** Which way the pulses run. */
  direction?: "in" | "out"
  /** Colour of the lanes. Any CSS colour. */
  color?: string
  /** Colour of most pulses. */
  signalColor?: string
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `BeamLanes`: `lines = 56`, `signals = 70`, `speed = 1`, `spread = 1`, `focus = 0.64`, `wave = 1`, `trail = 0.5`, `direction = "in"`, `color = "var(--primary)"`, `signalColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed): a number from 0.2 to 4 in steps of 0.1. Default 1.
- `lines` (Lanes): a number from 8 to 120 in steps of 2. Default 56.
- `signals` (Pulses): a number from 0 to 200 in steps of 5. Default 70.
- `spread` (Fan height): a number from 0.3 to 1.6 in steps of 0.05. Default 1.
- `focus` (Meeting point): a number from 0.25 to 0.9 in steps of 0.01. Default 0.64.
- `trail` (Tail length): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `direction` (Pulses run): one of "in", "out". Default "in".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<BeamLanes {...rest} className="size-full" />
<BeamLanes {...rest} className="grid items-end px-6 py-14 md:items-center md:px-14">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion the lanes and pulses are drawn once and do not move or lean to the pointer.

## Done when

- The file exports `BeamLanes` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
