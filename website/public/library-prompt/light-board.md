Build a React animated effect called `LightBoard`: "Light board".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/light-board.json
```

It writes `components/effects/light-board.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A scrolling sign made of round lights: the words cross the board one column at a time, lit lights glow and shade from one colour to another.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. lit lights, digits and punctuation added, speed in columns a second, the kit's canvas (sharp, pauses off screen), reduced motion shows a still line, drawing on the board left out.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `LightBoard`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LightBoardProps = {
  /** The words that scroll across. Letters, digits and simple punctuation. */
  text?: string
  /** Rows of lights. Letters are five lights tall and double from ten rows up. */
  rows?: number
  /** Width of one light, in pixels. */
  lightSize?: number
  /** Space between lights, in pixels. */
  gap?: number
  /** Columns the text moves each second. */
  speed?: number
  /** Which way the text travels. */
  direction?: "left" | "right"
  /** Hold the text still while the pointer is over the board. */
  pauseOnHover?: boolean
  /** Colour of lit lights at the left of the board. Any CSS colour. */
  color?: string
  /** Colour of lit lights at the right of the board. */
  colorTo?: string
  /** Colour of lights that are off. */
  offColor?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `LightBoard`: `text = "Next appointment 14:30"`, `rows = 7`, `lightSize = 6`, `gap = 3`, `speed = 16`, `direction = "left"`, `pauseOnHover = true`, `color = "var(--primary)"`, `colorTo = "var(--ring)"`, `offColor = "var(--input)"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Next appointment 14:30".
- `speed` (Speed, columns a second): a number from 2 to 60 in steps of 1. Default 16.
- `rows` (Rows of lights): a number from 5 to 16 in steps of 1. Default 7.
- `lightSize` (Light size, px): a number from 2 to 14 in steps of 1. Default 6.
- `gap` (Gap, px): a number from 1 to 8 in steps of 1. Default 3.
- `direction` (Direction): one of "left", "right". Default "left".
- `color` (Colour, left): a CSS colour, by default a theme variable. Default "var(--primary)".
- `colorTo` (Colour, right): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LightBoard {...rest} text="Harbor clinic" lightSize={15} gap={7} speed={9} pauseOnHover={false} />
<LightBoard {...rest} lightSize={15} gap={7} speed={14} direction="right" pauseOnHover={false} color={rest.colorTo} colorTo={rest.color} />
<LightBoard {...rest} text="Room 4 - Dr Okafor" lightSize={15} gap={7} speed={11} pauseOnHover={false} />
```

## Keyboard and screen readers

Screen readers get the text once; the canvas is hidden from them. Holding the pointer over the board stops it. With reduced motion the line is drawn once, from its first letter, and does not move.

## Done when

- The file exports `LightBoard` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
