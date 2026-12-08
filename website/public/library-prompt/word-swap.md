Build a React animated effect called `WordSwap`: "Word swap".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/word-swap.json
```

It writes `components/effects/word-swap.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

One word in a sentence that changes every few seconds, letter by letter, while the gap it sits in changes width smoothly so the sentence slides, not jumps.

## How it works

The old word leaves and the new one arrives letter by letter, and the gap it sits in changes width smoothly, so the rest of the sentence slides along instead of jumping.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `WordSwap`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `primary-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type WordSwapProps = {
  /** The words, shown in turn. When given, it is used instead of `text`. Each stays on one line. */
  words?: string[]
  /** The same words as one string, separated by a | character. */
  text?: string
  /** Seconds each word stays. */
  interval?: number
  /** How the letters change: rolled through the line, flipped over, or blurred across. */
  style?: Manner
  /** The way the letters travel. */
  direction?: "up" | "down"
  /** Set the changing word on a glowing chip filled with the accent. */
  highlight?: boolean
  /** The element to render. Inline by default, to sit inside a sentence. */
  as?: React.ElementType
  className?: string
}
```

Defaults, when a prop is left out:

- `WordSwap`: `text = "reminders|confirmations|follow-ups|recalls"`, `interval = 2.4`, `style = "roll"`, `direction = "up"`, `highlight = true`

## Settings

Each of these is a prop, with this range and default:

- `text` (Words, separated by |): text. Default "reminders|confirmations|follow-ups|recalls".
- `style` (Change): one of "roll", "flip", "blur". Default "roll".
- `direction` (Direction): one of "up", "down". Default "up".
- `interval` (Each word stays, seconds): a number from 1 to 6 in steps of 0.1. Default 2.4.
- `highlight` (Accent chip): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<WordSwap {...props} interval={1.7} />
<WordSwap {...props} />
```

## Keyboard and screen readers

Screen readers get one steady sentence with the first word; the changing letters are hidden and nothing is announced as it changes. Nothing here takes focus. With reduced motion the first word stays.

## Done when

- The file exports `WordSwap` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
