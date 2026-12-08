Build a React animated effect called `GlitchText`: "Glitch".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/glitch-text.json
```

It writes `components/effects/glitch-text.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A heading with two coloured copies behind it that sit as a fine fringe, then jump apart in short bursts while bands of the line slip sideways.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. fringe, displaced bands during a burst, no blend mode (works on light pages), words may wrap, keyframes scoped to motion-safe, props renamed.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `GlitchText`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type GlitchTextProps = {
  text?: string
  /** How far the coloured copies jump, in hundredths of the letter size. */
  intensity?: number
  /** Seconds between one burst and the next. */
  duration?: number
  /** How much of the colour fringe shows between bursts, from 0 to 1. */
  fringe?: number
  /** Bands of the line slip sideways during a burst. */
  slices?: boolean
  /** Colour of the first copy. Any CSS colour. */
  color?: string
  /** Colour of the second copy. */
  secondColor?: string
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

Defaults, when a prop is left out:

- `GlitchText`: `text = "No more no-shows"`, `intensity = 5`, `duration = 2.5`, `fringe = 0.5`, `slices = true`, `color = "var(--primary)"`, `secondColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "No more no-shows".
- `intensity` (Jump size): a number from 1 to 14 in steps of 0.5. Default 5.
- `duration` (Time between bursts, seconds): a number from 0.6 to 6 in steps of 0.1. Default 2.5.
- `fringe` (Fringe at rest): a number from 0 to 1 in steps of 0.05. Default 0.5.
- `slices` (Slipping bands): true or false. Default true.
- `color` (First colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `secondColor` (Second colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<GlitchText {...rest} as="p" className="text-[7.5rem] leading-[0.95] font-pack-display tracking-display text-balance" />
<GlitchText {...rest} as="h2" className="mt-4 text-display font-pack-display tracking-display text-balance" />
```

## Keyboard and screen readers

Screen readers get the text once; the coloured copies and bands are hidden from them. Nothing needs a pointer or a key. With reduced motion the copies rest as a still colour fringe and nothing jumps.

## Done when

- The file exports `GlitchText` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
