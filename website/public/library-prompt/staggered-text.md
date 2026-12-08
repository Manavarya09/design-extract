Build a React animated effect called `StaggeredText`: "Staggered reveal".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/staggered-text.json
```

It writes `components/effects/staggered-text.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A heading that arrives by letter, word or line: rising from the baseline, coming into focus, fading or dropping in, each piece lit as it lands.

## How it works

Each piece rises out of the baseline, comes into focus, fades or drops into place, on a long ease-out so it lands instead of stopping. Each piece arrives in an accent colour and cools to the text colour.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `StaggeredText`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type StaggeredTextProps = {
  text?: string
  /** The pieces that arrive one after another. Lines only break between words. */
  by?: "letter" | "word" | "line"
  /** How a piece arrives: up from the baseline, into focus, a plain fade, or dropped with a slight turn. */
  style?: Entrance
  /** Seconds between one letter and the next. Words wait 2.5 times as long, lines 4 times. */
  stagger?: number
  /** Seconds one piece takes to land. */
  duration?: number
  /** When it runs: once it is on screen, or as soon as it is on the page. */
  trigger?: "view" | "mount"
  /** The colour a piece has as it lands, before it cools to the text colour. Any CSS colour. */
  glow?: string
  /** Seconds the finished line stays before it leaves and arrives again. 0 runs it once. */
  repeat?: number
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

Defaults, when a prop is left out:

- `StaggeredText`: `text = "Fewer no-shows, fuller days"`, `by = "letter"`, `style = "rise"`, `stagger = 0.03`, `duration = 0.9`, `trigger = "view"`, `glow = "var(--ring)"`, `repeat = 0`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text): text. Default "Fewer no-shows, fuller days".
- `style` (Entrance): one of "rise", "blur", "fade", "drop". Default "rise".
- `by` (Piece by piece): one of "letter", "word", "line". Default "letter".
- `stagger` (Delay between letters, seconds): a number from 0 to 0.12 in steps of 0.005. Default 0.03.
- `duration` (Duration, seconds): a number from 0.2 to 2.4 in steps of 0.1. Default 0.9.
- `glow` (Lit colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `repeat` (Repeat after, seconds (0 is once)): a number from 0 to 6 in steps of 0.5. Default 0.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<StaggeredText as="h2" className="relative text-[5.5rem] leading-[1] font-pack-display tracking-display text-balance" {...props} trigger="mount" repeat={1.3} />
<StaggeredText as="h2" className="mt-4 text-display font-pack-display tracking-display text-balance" {...props} />
```

## Keyboard and screen readers

Screen readers get the whole text once; the moving pieces are hidden from them. Nothing here takes focus. With reduced motion the text is simply there, finished, and does not repeat.

## Done when

- The file exports `StaggeredText` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
