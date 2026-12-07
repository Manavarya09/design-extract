Build a React animated effect called `WarpTunnel`: "Warp tunnel".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Four grid walls drawn in perspective make a tunnel around the content, with blocks of light flying along the walls toward the viewer.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. in place of the motion library; beams already in flight on mount; fog at the far end; still for reduced motion. Four grid walls drawn in perspective make a tunnel around the content, and blocks of light fly along the walls toward the viewer.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WarpTunnelProps = {
  /** Strength of the perspective, in pixels. Smaller is deeper. */
  perspective?: number
  /** Beams of light on each of the four walls. */
  beamsPerSide?: number
  /** Width of one grid cell and of a beam, as a percentage of the wall. */
  beamSize?: number
  /** Seconds a beam takes to fly the length of the tunnel. */
  duration?: number
  /** Colour of the grid lines. Any CSS colour. */
  gridColor?: string
  /** Colour of the beams. */
  beamColor?: string
  /** Colour of every other beam. */
  secondColor?: string
  /** Hide the far end of the tunnel in a haze, with a light at its centre. */
  fog?: boolean
  className?: string
  children?: React.ReactNode
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (Flight time, seconds): a number from 0.8 to 8 in steps of 0.2. Default 3.
- `beamsPerSide` (Beams on each wall): a number from 0 to 8 in steps of 1. Default 3.
- `beamSize` (Cell size, percent): a number from 2 to 12 in steps of 1. Default 5.
- `perspective` (Perspective, px): a number from 40 to 300 in steps of 10. Default 100.
- `beamColor` (Beam colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second beam colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `fog` (Haze at the far end): true or false. Default false.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## Keyboard and screen readers

The tunnel is decoration and is hidden from screen readers; whatever you put inside stays ordinary content in front of it. With reduced motion the walls and the beams are drawn in place and nothing moves.

## Done when

- The file exports `WarpTunnel` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
