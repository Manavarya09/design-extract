Build a React animated effect called `FlickerSquares`: "Flicker squares".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/flicker-squares.json
```

It writes `components/effects/flicker-squares.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A background of small squares that flicker at random, with slow clouds of light drifting across and a few squares sparking in a second colour.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. pointer; fades at the edges; repeatable still frame for reduced motion; pauses off screen; drawn in CSS pixels. A background of small squares, each at its own brightness, re-rolled at random so the field flickers.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `FlickerSquares`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FlickerSquaresProps = {
  /** Side of one square, in pixels. */
  squareSize?: number
  /** Space between squares, in pixels. */
  gap?: number
  /** How often a square re-rolls its brightness: the chance each second. */
  flicker?: number
  /** Brightness of the brightest squares, 0 to 1. */
  maxOpacity?: number
  /** Share of squares that light in the second colour, 0 to 1. */
  sparks?: number
  /** Colour of the squares. Any CSS colour. */
  color?: string
  /** Colour of the sparks and of squares near the pointer. */
  sparkColor?: string
  /** Fade the field out toward the edges. */
  fade?: boolean
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `FlickerSquares`: `squareSize = 4`, `gap = 6`, `flicker = 0.3`, `maxOpacity = 0.6`, `sparks = 0.05`, `color = "var(--primary)"`, `sparkColor = "var(--ring)"`, `fade = true`

## Settings

Each of these is a prop, with this range and default:

- `squareSize` (Square, px): a number from 2 to 14 in steps of 1. Default 4.
- `gap` (Gap, px): a number from 2 to 16 in steps of 1. Default 6.
- `flicker` (Flicker, chance a second): a number from 0 to 3 in steps of 0.1. Default 0.3.
- `maxOpacity` (Brightness): a number from 0.1 to 1 in steps of 0.05. Default 0.6.
- `sparks` (Sparks, share): a number from 0 to 0.4 in steps of 0.01. Default 0.05.
- `color` (Square colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `sparkColor` (Spark colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `fade` (Fade at the edges): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FlickerSquares {...props} squareSize={…} gap={…} maxOpacity={…} flicker={…} className="h-[630px]" />
<FlickerSquares {...props} className="grid place-items-center px-6 py-20 text-center">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion the squares are drawn once, nothing flickers and nothing follows the pointer.

## Done when

- The file exports `FlickerSquares` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
