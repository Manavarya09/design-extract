Build a React interface motion called `StreamingText`: "Streaming text".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Generated text shown as it arrives: each new piece, however many words, comes in with one 200ms fade. Nothing is animated letter by letter, and text already there never moves.

## How it works

Text that is being generated, shown as it arrives. Give it the text so far; each time the text grows, the new part comes in as one piece with a short fade, however many words it holds. Nothing is animated letter by letter, and text that is already there never moves or fades again (pieces older than the last dozen are folded into plain text). The fade is a CSS transition from @starting-style. Screen readers are not read every piece: the visible text is hidden from them, and a status region is given the whole text once, when `done` is true. With reduced motion each piece is there at once or with a fade of 150ms or less.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library. Use CSS transitions and animations (`@starting-style`, `linear()`, scroll-driven animations where they fit) and the Web Animations API. A small spring helper of your own is fine where a gesture needs one.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StreamingTextProps = Omit<React.ComponentProps<"div">, "children"> & {
  /** The text so far. It should only grow; a different text starts again. */
  text: string
  /** True when the text is complete: it is then given to screen readers. */
  done?: boolean
  /** Milliseconds each new piece takes to fade in. */
  duration?: number
  /** The curve of the fade, as CSS. */
  easing?: string
}
```

## Settings

Each of these is a prop, with this range and default:

- `duration` (Fade, ms): a number from 0 to 800 in steps of 10. Default 200.
- `easing` (Curve): one of "cubic-bezier(0, 0, 0, 1)", "cubic-bezier(0.2, 0, 0, 1)", "cubic-bezier(0.3, 0, 1, 1)", "cubic-bezier(0.05, 0.7, 0.1, 1)", "cubic-bezier(0.3, 0, 0.8, 0.15)", "cubic-bezier(0.4, 0, 0.2, 1)", "cubic-bezier(0.16, 1, 0.3, 1)", "cubic-bezier(0.22, 1, 0.36, 1)", or any other valid value. Default "ease-out".

## The feel, in numbers

It is set off by a press or click. Hold to these values; they are the point of the piece.

- **Each piece**: 200ms with `ease-out`. Starts from: opacity 0. Why: Common practice in chat interfaces: fade each chunk in over 150 to 300ms, never each character, so the text reads as arriving and not as typing.

The same timing, written as CSS, for reference:

```css
/* Append each chunk as its own <span class="piece">. */
.piece {
  opacity: 1;
  transition: opacity 200ms ease-out;
}
@starting-style {
  .piece { opacity: 0; }
}
@media (prefers-reduced-motion: reduce) {
  .piece { transition-duration: min(200ms, 150ms); }
}
```

## Motion rules

- Animate only transform (translate, scale, rotate), opacity, filter and clip-path. Never width, height, top, left or margin.
- Nothing moves on first paint. It moves only when the person acts.
- Leaving is never slower than arriving.
- An animation never moves keyboard focus.

## With reduced motion

When the person has asked for less motion (`prefers-reduced-motion: reduce`): Each piece is there at once, or with a fade of 150ms or less. Nothing moves in either case.

## Keyboard and screen readers

The visible text is hidden from screen readers while it grows, so they are not read every piece. A status region is given the whole text once, when it is finished, and the block is marked aria-busy until then. Focus stays on the button.

## Done when

- The file exports `StreamingText` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
