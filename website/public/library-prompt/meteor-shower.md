Build a React animated effect called `MeteorShower`: "Meteor shower".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/meteor-shower.json
```

It writes `components/effects/meteor-shower.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A background of meteors falling at one angle, each with a bright head, a soft glow and a tail that fades behind it. Near ones are larger and faster.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. lit head added; repeatable placement so server and browser agree; one still frame for reduced motion; pauses off screen.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `MeteorShower`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MeteorShowerProps = {
  /** How many meteors are in the cycle. */
  count?: number
  /** Direction of travel, in degrees: 0 is to the right, 90 is straight down. */
  angle?: number
  /** How fast they fall. 1 crosses the element in two to seven seconds. */
  speed?: number
  /** Length of the tail of the nearest meteors, in pixels. */
  tail?: number
  /** Thickness of the nearest meteors, in pixels. */
  size?: number
  /** Colour of the tail. Any CSS colour. */
  color?: string
  /** Colour of the head and its glow. */
  headColor?: string
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `MeteorShower`: `count = 20`, `angle = 145`, `speed = 1`, `tail = 180`, `size = 2`, `color = "var(--primary)"`, `headColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `count` (Meteors): a number from 4 to 60 in steps of 1. Default 20.
- `speed` (Speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `angle` (Direction, degrees): a number from 20 to 160 in steps of 5. Default 145.
- `tail` (Tail, px): a number from 40 to 400 in steps of 10. Default 180.
- `size` (Thickness, px): a number from 1 to 5 in steps of 0.5. Default 2.
- `color` (Tail colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `headColor` (Head colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<MeteorShower {...props} tail={…} size={…} count={…} className="h-[630px]" >
<MeteorShower {...props} className="grid place-items-center px-6 py-20 text-center" >
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion one still frame of the shower is drawn and nothing moves.

## Done when

- The file exports `MeteorShower` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
