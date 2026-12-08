Build a React animated effect called `IconGlobe`: "Icon globe".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/icon-globe.json
```

It writes `components/effects/icon-globe.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Icons spread over a wire globe that turns slowly: near ones large and bright, far ones small and dim. Drag to spin it, or let the pointer steer it.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. drag with momentum via pointer events; own pause button; theme colours; still for reduced motion; pauses off screen.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `IconGlobe`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `card`, `card-foreground`, `primary`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type IconGlobeProps = {
  /** The icons: any elements. Around twenty fill the sphere well. */
  icons?: React.ReactNode[]
  /** Width and height of the globe, in pixels. It shrinks to fit a narrow parent. */
  size?: number
  /** Width and height of an icon at the front, in pixels. */
  iconSize?: number
  /** How fast it turns by itself. 0 holds it still until it is dragged. */
  speed?: number
  /** How much icons at the back shrink and dim, 0 to 1. */
  depth?: number
  /** Draw the lines of the globe behind the icons. */
  wire?: boolean
  /** Let people spin it by dragging. */
  draggable?: boolean
  /** Show the pause button. Leave it on unless the page has its own way to stop motion. */
  showControl?: boolean
  /** Colour of the shading inside the globe. Any CSS colour. */
  color?: string
  /** Colour of the light on its far edge. */
  secondColor?: string
  /** What screen readers call the figure. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `IconGlobe`: `icons = []`, `size = 380`, `iconSize = 44`, `speed = 1`, `depth = 0.7`, `wire = true`, `draggable = true`, `showControl = true`, `color = "var(--primary)"`, `secondColor = "var(--ring)"`, `label = "A turning globe of icons"`

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed): a number from 0 to 4 in steps of 0.1. Default 1.
- `size` (Globe size, px): a number from 240 to 520 in steps of 10. Default 380.
- `iconSize` (Icon size, px): a number from 28 to 72 in steps of 2. Default 44.
- `depth` (Depth): a number from 0 to 1 in steps of 0.05. Default 0.7.
- `wire` (Globe lines): true or false. Default true.
- `color` (Colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Edge light): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<IconGlobe {...props} icons={icons} label={label} size={…} iconSize={…} showControl={false} />
<IconGlobe {...props} icons={icons} label={label} />
```

## Keyboard and screen readers

The globe is read as one image with the label you give it. A real pause button, reachable by Tab, stops and starts the turning. With reduced motion the globe is drawn still, the button is not shown and dragging is off.

## Done when

- The file exports `IconGlobe` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
