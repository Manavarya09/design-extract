Build a React animated effect called `Loupe`: "Loupe".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A round magnifying glass that follows the pointer over anything inside it and shows an enlarged copy underneath. It wanders slowly when nobody is pointing.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. with theme colours; arrow keys move it; the copy is inert and hidden from screen readers; still for reduced motion. A round magnifying glass over whatever is inside. It follows the pointer, showing an enlarged copy of the content under it, and wanders slowly when nobody is pointing.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LoupeProps = {
  /** What is magnified. It is rendered twice, so give it no ids. */
  children?: React.ReactNode
  /** How much the glass enlarges: 1.6 is 160 percent. */
  zoom?: number
  /** Diameter of the glass, in pixels. */
  size?: number
  /** Wander slowly when no pointer is over it. Off, the glass shows only on hover and focus. */
  idle?: boolean
  /** How much the glass lags behind the pointer, 0 to 1. */
  smoothing?: number
  /** Colour of the rim. Any CSS colour. */
  rimColor?: string
  /** Colour of the glow under the glass. */
  glowColor?: string
  /** What screen readers call the region. */
  label?: string
  className?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `zoom` (Zoom): a number from 1.1 to 3 in steps of 0.1. Default 1.6.
- `size` (Glass, px): a number from 90 to 280 in steps of 10. Default 170.
- `smoothing` (Lag): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `idle` (Wander when idle): true or false. Default true.
- `rimColor` (Rim colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `glowColor` (Glow colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The content is read once; the enlarged copy is hidden from screen readers and cannot take focus. The region takes focus by Tab: arrow keys move the glass and Escape puts it away. With reduced motion the glass rests in one place and does not follow the pointer; arrow keys still move it.

## Done when

- The file exports `Loupe` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
