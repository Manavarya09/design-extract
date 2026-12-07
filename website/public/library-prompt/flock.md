Build a React animated effect called `Flock`: "Flock".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A background of small darts that fly as a flock: they follow their neighbours, sweep after a slow lure and scatter from the pointer.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. (no background wash), a slow wandering lure, frame-rate independent steps, seeded start, a settled still frame for reduced motion, pauses off screen.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FlockProps = {
  /** How many birds. */
  count?: number
  /** How fast they fly: 1 is the designed pace. */
  speed?: number
  /** Length of a bird, in pixels. */
  size?: number
  /** Length of the tail behind each bird: 0 is none, 1 is long. */
  trail?: number
  /** How strongly birds pull together and match their neighbours. */
  cohesion?: number
  /** How far the pointer scatters them, in pixels. 0 turns that off. */
  reach?: number
  /** What a bird is drawn as. */
  shape?: "dart" | "dot"
  /** Colour of most birds. Any CSS colour. */
  color?: string
  /** Colour of about a third of the birds. */
  secondColor?: string
  /** Colour of the remaining few. */
  thirdColor?: string
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `count` (Birds): a number from 30 to 280 in steps of 10. Default 150.
- `speed` (Speed): a number from 0.3 to 2.5 in steps of 0.1. Default 1.
- `size` (Bird size, px): a number from 4 to 16 in steps of 1. Default 8.
- `trail` (Tail length): a number from 0 to 1 in steps of 0.05. Default 0.6.
- `cohesion` (Pull together): a number from 0 to 2.5 in steps of 0.1. Default 1.
- `shape` (Shape): one of "dart", "dot". Default "dart".
- `color` (Main colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion the flock is drawn once, already gathered, and does not move or react to the pointer.

## Done when

- The file exports `Flock` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
