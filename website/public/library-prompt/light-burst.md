Build a React animated effect called `LightBurst`: "Light burst".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/light-burst.json
```

It writes `components/effects/light-burst.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A heading that throws rays of light out from its letters, shifting from one accent to the other, with the source following the pointer.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. instead of a WebGL shader, two theme colours in place of the RGB split, text may wrap, idle drift, a still frame for reduced motion, pauses off screen.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `LightBurst`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LightBurstProps = {
  text?: string
  /** How far the light streaks out from the letters, from 0 to 1. */
  spread?: number
  /** How many rays the light breaks into around the circle. */
  rays?: number
  /** How bright the streaks are. */
  intensity?: number
  /** How fast the rays shift and the source drifts: 0 holds them still. */
  speed?: number
  /** The source of the light follows the pointer while it is over the block. */
  follow?: boolean
  /** Colour of the light close to the letters. Any CSS colour. */
  color?: string
  /** Colour the light turns to as it travels out. */
  outerColor?: string
  /** The element the text is rendered as, so a heading stays a heading. */
  as?: React.ElementType
  /** Classes for the block: its size and padding. */
  className?: string
  /** Classes for the text: its size and weight. */
  textClassName?: string
}
```

Defaults, when a prop is left out:

- `LightBurst`: `text = "Booked in seconds"`, `spread = 0.55`, `rays = 34`, `intensity = 1`, `speed = 1`, `follow = true`, `color = "var(--primary)"`, `outerColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Booked in seconds".
- `spread` (Reach): a number from 0.1 to 0.9 in steps of 0.05. Default 0.55.
- `rays` (Rays): a number from 6 to 80 in steps of 2. Default 34.
- `intensity` (Brightness): a number from 0.3 to 2 in steps of 0.1. Default 1.
- `speed` (Speed): a number from 0 to 3 in steps of 0.1. Default 1.
- `follow` (Follow the pointer): true or false. Default true.
- `color` (Inner colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `outerColor` (Outer colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LightBurst {...rest} as="p" className="size-full" textClassName="text-[7rem] leading-[0.95] font-pack-display tracking-display" />
<LightBurst {...rest} as="h2" className="size-full min-h-[30rem] py-28" />
```

## Keyboard and screen readers

The heading is real text, read once by screen readers; the canvas of light behind it is hidden from them. Nothing needs a pointer or a key. With reduced motion the rays are drawn once and stay still.

## Done when

- The file exports `LightBurst` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
