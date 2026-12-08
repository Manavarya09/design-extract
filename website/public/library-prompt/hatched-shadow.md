Build a React animated effect called `HatchedShadow`: "Hatched shadow".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/hatched-shadow.json
```

It writes `components/effects/hatched-shadow.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A heading with a shadow drawn in fine diagonal lines that never stop sliding, set just behind the letters.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. (colours from theme variables, repeating hatch with no seams, speed, spacing, offset and direction props, runs through the Web Animations API, stops off screen, still with reduced motion, one accessible name). A heading with a second copy of itself set just behind it, filled with fine diagonal lines instead of ink. The lines slide without end, so the shadow looks like it is being drawn all the time.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `HatchedShadow`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type HatchedShadowProps = {
  text?: string
  /** Colour of the hatched lines. Any CSS colour. */
  color?: string
  /** How far the shadow sits from the letters, in em. */
  offset?: number
  /** Distance from one line to the next, in em. */
  gap?: number
  /** How much of each gap the line fills, from 0.1 to 0.9. */
  weight?: number
  /** Lines passing a second. 0 holds them still. */
  speed?: number
  /** Which corner the shadow falls towards. */
  direction?: "right" | "left"
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

Defaults, when a prop is left out:

- `HatchedShadow`: `text = "Fully booked"`, `color = "var(--ring)"`, `offset = 0.07`, `gap = 0.07`, `weight = 0.4`, `speed = 2`, `direction = "right"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Fully booked".
- `speed` (Lines a second): a number from 0 to 8 in steps of 0.5. Default 2.
- `offset` (Shadow distance, em): a number from 0.02 to 0.12 in steps of 0.01. Default 0.07.
- `gap` (Line spacing, em): a number from 0.03 to 0.14 in steps of 0.01. Default 0.07.
- `weight` (Line weight): a number from 0.1 to 0.9 in steps of 0.05. Default 0.4.
- `direction` (Falls to the): one of "right", "left". Default "right".
- `color` (Line colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<HatchedShadow as="h2" className="relative max-w-[6.5em] text-[10rem] leading-[0.95] font-pack-display tracking-display italic" {...props} offset={…} />
<HatchedShadow as="h2" className="mt-4 text-display leading-[1.02] font-pack-display tracking-display italic" {...props} />
```

## Keyboard and screen readers

Screen readers get the text once; the hatched copy behind it is hidden from them. With reduced motion the shadow is drawn and its lines stay still.

## Done when

- The file exports `HatchedShadow` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
