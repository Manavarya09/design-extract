Build a React animated effect called `GlitchText`: "Glitch".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A heading with two coloured copies behind it that sit as a fine fringe, then jump apart in short bursts while bands of the line slip sideways.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. fringe, displaced bands during a burst, no blend mode (works on light pages), words may wrap, keyframes scoped to motion-safe, props renamed.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type GlitchTextProps = {
  text?: string
  /** How far the coloured copies jump, in hundredths of the letter size. */
  intensity?: number
  /** Seconds between one burst and the next. */
  duration?: number
  /** How much of the colour fringe shows between bursts, from 0 to 1. */
  fringe?: number
  /** Bands of the line slip sideways during a burst. */
  slices?: boolean
  /** Colour of the first copy. Any CSS colour. */
  color?: string
  /** Colour of the second copy. */
  secondColor?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "No more no-shows".
- `intensity` (Jump size): a number from 1 to 14 in steps of 0.5. Default 5.
- `duration` (Time between bursts, seconds): a number from 0.6 to 6 in steps of 0.1. Default 2.5.
- `fringe` (Fringe at rest): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `slices` (Slipping bands): true or false. Default true.
- `color` (First colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

Screen readers get the text once; the coloured copies and bands are hidden from them. Nothing needs a pointer or a key. With reduced motion the copies rest as a still colour fringe and nothing jumps.

## Done when

- The file exports `GlitchText` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
