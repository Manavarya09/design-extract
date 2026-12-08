Build a React animated effect called `CharacterRain`: "Character rain".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/character-rain.json
```

It writes `components/effects/character-rain.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A background of falling columns of characters, each drop led by a lit character with a fading tail that keeps changing behind it.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. tail on a clear canvas (no black wash), heads in a second colour, sized to its box instead of the window, seeded start, a still frame for reduced motion, pauses off screen.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `CharacterRain`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CharacterRainProps = {
  /** Size of a character, in pixels. */
  size?: number
  /** How fast the drops fall: 1 is the designed pace. */
  speed?: number
  /** Drops per column: below 1 leaves some columns empty. */
  density?: number
  /** Length of the tail behind each drop, in characters. */
  tail?: number
  /** What the characters are drawn from. */
  glyphs?: "mixed" | "letters" | "digits" | "binary" | "symbols"
  /** Colour of the tails. Any CSS colour. */
  color?: string
  /** Colour of the leading character of each drop. */
  headColor?: string
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `CharacterRain`: `size = 18`, `speed = 1`, `density = 1`, `tail = 18`, `glyphs = "mixed"`, `color = "var(--primary)"`, `headColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `size` (Character size, px): a number from 10 to 32 in steps of 1. Default 18.
- `density` (Drops per column): a number from 0.2 to 2 in steps of 0.1. Default 1.
- `tail` (Tail length, characters): a number from 4 to 36 in steps of 1. Default 18.
- `glyphs` (Characters): one of "mixed", "letters", "digits", "binary", "symbols". Default "mixed".
- `color` (Tail colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `headColor` (Leading colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CharacterRain {...rest} size={…} density={…} className="size-full" />
<CharacterRain {...rest} className="grid place-items-center px-6 py-20">
```

## Keyboard and screen readers

The canvas is decoration and is hidden from screen readers; whatever you put inside stays ordinary content on top of it. With reduced motion the drops are drawn once and do not fall or change.

## Done when

- The file exports `CharacterRain` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
