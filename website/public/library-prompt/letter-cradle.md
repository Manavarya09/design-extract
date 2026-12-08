Build a React animated effect called `LetterCradle`: "Letter cradle".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/letter-cradle.json
```

It writes `components/effects/letter-cradle.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A headline hung from a rail like a Newton's cradle: lift a letter, let go, and the knock passes along the word and throws out the far end.

## How it works

MIT License of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software. THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE. a repeat interval, swing time as a prop, the kit's frame loop (pauses off screen), reduced motion hangs still, type scales to the length of the line.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `LetterCradle`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `foreground`, `primary`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type LetterCradleProps = {
  /** The line hung from the rail. One line. */
  text?: string
  /** How much speed a knock keeps, 0 to 1. Steel is about 0.95. */
  bounce?: number
  /** Seconds one full swing takes. */
  period?: number
  /** Lift an end letter and let it go when the line comes on screen. */
  intro?: boolean
  /** Seconds at rest before an end letter is lifted again. 0 never repeats. */
  repeat?: number
  /** Colour of the letters. Any CSS colour. */
  color?: string
  /** Colour of the rail, the threads and their pins. */
  railColor?: string
  /** Colour at the middle of the rail and the top of each thread. */
  glowColor?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `LetterCradle`: `text = "Momentum"`, `bounce = 0.97`, `period = 0.72`, `intro = true`, `repeat = 3`, `color = "var(--foreground)"`, `railColor = "var(--primary)"`, `glowColor = "var(--ring)"`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Momentum".
- `bounce` (Bounce): a number from 0.5 to 1 in steps of 0.01. Default 0.97.
- `period` (Swing time, seconds): a number from 0.4 to 1.6 in steps of 0.02. Default 0.72.
- `repeat` (Lift again after, seconds): a number from 0 to 8 in steps of 0.5. Default 3.
- `color` (Letter colour): a CSS colour, by default a theme variable. Default "var(--foreground)".
- `railColor` (Rail colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `glowColor` (Knock colour): a CSS colour, by default a theme variable. Default "var(--ring)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<LetterCradle {...rest} />
<LetterCradle {...rest} className="mt-2" />
```

## Keyboard and screen readers

Screen readers get the text once; the swinging letters are hidden from them. It is decoration with nothing to operate by keyboard. With reduced motion the letters hang still and ignore the pointer.

## Done when

- The file exports `LetterCradle` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
