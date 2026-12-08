Build a React animated effect called `ComicLettering`: "Comic lettering".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/comic-lettering.json
```

It writes `components/effects/comic-lettering.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Slanted capitals filled with drifting halftone dots, thickly outlined with a hard shadow, that punch in one letter at a time.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. font list dropped; letters land one at a time, each with its own tilt; the dots drift; replays on hover or a timer; stops off screen; reduced motion; one accessible name). Comic-book lettering: heavy slanted capitals filled with halftone dots, with a thick outline and a hard shadow. The letters punch in one after another, overshoot and settle, and the dots keep sliding through them.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ComicLettering`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ComicLetteringProps = {
  text?: string
  /** Colour the letters are filled with. Any CSS colour. */
  color?: string
  /** Colour of the halftone dots. */
  dotColor?: string
  /** Colour of the outline round each letter. */
  outline?: string
  /** Colour of the hard shadow. */
  shadow?: string
  /** Distance from one dot to the next, in em. */
  dot?: number
  /** Slant of the whole line, in degrees. */
  skew?: number
  /** How unevenly the letters sit, in degrees of tilt. 0 sets them straight. */
  tilt?: number
  /** How far the hard shadow falls, in em. */
  depth?: number
  /** Seconds between one letter landing and the next. */
  stagger?: number
  /** Keep the dots sliding through the letters. */
  drift?: boolean
  /** Seconds between automatic runs. 0 runs once when it comes on screen, then only when pointed at. */
  repeat?: number
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

Defaults, when a prop is left out:

- `ComicLettering`: `text = "Slot filled"`, `color = "var(--ring)"`, `dotColor = "var(--primary)"`, `outline = "var(--foreground)"`, `shadow = "var(--primary)"`, `dot = 0.1`, `skew = -8`, `tilt = 4`, `depth = 0.07`, `stagger = 0.06`, `drift = true`, `repeat = 0`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Slot filled".
- `skew` (Slant, degrees): a number from -16 to 16 in steps of 1. Default -8.
- `tilt` (Unevenness, degrees): a number from 0 to 6 in steps of 0.5. Default 4.
- `dot` (Dot spacing, em): a number from 0.05 to 0.22 in steps of 0.01. Default 0.1.
- `depth` (Shadow distance, em): a number from 0 to 0.14 in steps of 0.01. Default 0.07.
- `drift` (Dots drift): true or false. Default true.
- `color` (Fill colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ComicLettering as="h2" className="relative max-w-[5.2em] text-[10.5rem] leading-[0.98] tracking-tight" {...props} repeat={…} />
<ComicLettering as="h2" className="mt-5 text-[clamp(3rem,11vw,6.5rem)] leading-[1] tracking-tight" {...props} />
```

## Keyboard and screen readers

Screen readers get the text once, in its own case; the drawn letters are hidden from them. Pointing at it only replays the entrance. With reduced motion the lettering is shown finished and the dots stay still.

## Done when

- The file exports `ComicLettering` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
