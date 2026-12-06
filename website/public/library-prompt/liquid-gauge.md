Build a React animated effect called `LiquidGauge`: "Liquid gauge".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A usage meter filled with liquid: the level overshoots and settles, the surface sloshes when dragged or stirred, and bubbles rise while it fills.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. glows instead), sizes in em so it scales, the kit's frame loop (pauses off screen), reduced motion moves the level at once with a flat surface.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LiquidGaugeProps = {
  /** Controlled fill, 0 to 100. */
  value?: number
  /** Starting fill when not controlled. */
  defaultValue?: number
  /** Called with the new fill when the person drags or uses the keys. */
  onValueChange?: (value: number) => void
  /** Show the level only; no dragging, no keys. */
  readOnly?: boolean
  /** The name of what is being measured. */
  label?: string
  /** Capacity shown under the number, in `unit`. */
  total?: number
  /** Unit for the capacity. */
  unit?: string
  /** From this fill on, the gauge says it is almost full and the rim glows. */
  warnAt?: number
  /** How lively the surface is: 0 is flat, 1 is water, 2 is choppy. */
  slosh?: number
  /** Colour of the liquid. Text inside it uses the accent's ink colour. */
  color?: string
  /** Colour of the bright band on the surface and of the bubbles' rim. */
  rimColor?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `value` (Fill, percent): a number from 0 to 100 in steps of 1. Default 72.
- `slosh` (Liveliness): a number from 0 to 2 in steps of 0.1. Default 1.
- `warnAt` (Almost full from, percent): a number from 50 to 100 in steps of 1. Default 90.
- `label` (Label): text. Default "Storage".
- `rimColor` (Surface colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `readOnly` (Read only): true or false. Default false.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

It is a slider with a label and a spoken value: arrow keys change it by 1, Page Up and Page Down by 10, Home and End jump to the ends. Read-only it is announced as a meter. With reduced motion the level moves at once and the surface stays flat.

## Done when

- The file exports `LiquidGauge` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
