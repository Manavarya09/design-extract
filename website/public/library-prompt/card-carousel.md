Build a React animated effect called `CardCarousel`: "Card carousel".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/card-carousel.json
```

It writes `components/effects/card-carousel.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Cards set round a turning ring in 3D: it drifts by itself, far cards fall into shadow, and you can drag it, flick it, or step it with two buttons.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. theme colours, far cards dim, card backs, previous and next buttons, sizes follow the container, pauses off screen, reduced motion turns in steps only.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `CardCarousel`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CardCarouselProps = {
  /** Your own cards, one per face. Leave out to get drawn sample cards. */
  items?: React.ReactNode[]
  /** How many sample cards to draw when `items` is not given. */
  count?: number
  /** Degrees a second the ring turns by itself. 0 keeps it still. */
  speed?: number
  /** Which way it turns by itself. */
  direction?: "left" | "right"
  /** Widest a card gets, in pixels. It shrinks to fit narrow containers. */
  cardWidth?: number
  /** Space between neighbouring cards, in pixels. */
  gap?: number
  /** How far the ring leans towards you, in degrees. */
  tilt?: number
  /** Show the previous and next buttons. */
  controls?: boolean
  /** First colour of the sample cards. */
  color?: string
  /** Second colour of the sample cards. */
  colorTo?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `CardCarousel`: `count = 12`, `speed = 14`, `direction = "left"`, `cardWidth = 170`, `gap = 16`, `tilt = 6`, `controls = true`, `color = "var(--primary)"`, `colorTo = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `count` (Cards): a number from 5 to 18 in steps of 1. Default 12.
- `speed` (Speed, degrees a second): a number from 0 to 60 in steps of 1. Default 14.
- `direction` (Direction): one of "left", "right". Default "left".
- `tilt` (Lean, degrees): a number from 0 to 14 in steps of 1. Default 6.
- `gap` (Gap, px): a number from 0 to 60 in steps of 2. Default 16.
- `color` (Colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `colorTo` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CardCarousel {...rest} items={items} controls={false} cardWidth={240} />
<CardCarousel {...rest} items={items} className="mt-2" />
```

## Keyboard and screen readers

It is a labelled group with real Previous and Next buttons, reachable by Tab, and the position is announced after each step. The sample cards are decoration and hidden from screen readers; your own cards are read. With reduced motion the ring stands still, cannot be dragged, and the buttons turn it one card at once.

## Done when

- The file exports `CardCarousel` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
