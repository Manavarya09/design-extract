Build a React animated effect called `ArrivingList`: "Arriving list".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/arriving-list.json
```

It writes `components/effects/arriving-list.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A feed that keeps arriving: each new item springs in at one end, the rest slide along to make room, and the oldest fades out.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. loops without end, keeps a fixed number in view and lets the oldest leave, arrives from the top or the bottom, rings each newcomer, waits while pointed at, focused, off screen or hidden; a full, still list with reduced motion). Every so often the next item drops in at one end with a small spring, the ones already there slide along to make room, and the oldest fades out at the other end.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ArrivingList`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ArrivingListProps = {
  /** Seconds between arrivals. */
  interval?: number
  /** How many items are in view at once. */
  visible?: number
  /** The end new items arrive at. */
  from?: "top" | "bottom"
  /** Seconds an arrival, and the slide that makes room for it, takes. */
  duration?: number
  /** Colour of the ring that marks the newest item as it arrives. Any CSS colour. */
  highlight?: string
  /** Hold new arrivals while the pointer is over the list. It always holds while something inside has focus. */
  pauseOnHover?: boolean
  /** A name for the list, read by screen readers. */
  label?: string
  className?: string
  /** The items, oldest first. Each child becomes one list item; they come round again when they run out. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `ArrivingList`: `interval = 1.6`, `visible = 4`, `from = "top"`, `duration = 0.55`, `highlight = "var(--ring)"`, `pauseOnHover = true`

## Settings

Each of these is a prop, with this range and default:

- `interval` (Seconds between arrivals): a number from 0.6 to 5 in steps of 0.2. Default 1.6.
- `visible` (Items in view): a number from 1 to 6 in steps of 1. Default 4.
- `from` (Arrives at the): one of "top", "bottom". Default "top".
- `duration` (Arrival, seconds): a number from 0.2 to 1.4 in steps of 0.05. Default 0.55.
- `highlight` (Light on the newest): a CSS colour, by default a theme variable. Default "var(--ring)".
- `pauseOnHover` (Hold while pointed at): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ArrivingList {...rest} visible={4} interval={…} label="Front desk activity" className="relative gap-4">
<ArrivingList {...rest} label="Front desk activity" className="mx-auto max-w-md min-w-0">
```

## Keyboard and screen readers

It is an ordinary list, and the item on its way out is hidden from screen readers. New arrivals wait while the pointer is over the list or something inside has focus. With reduced motion the list is shown full and nothing arrives.

## Done when

- The file exports `ArrivingList` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
