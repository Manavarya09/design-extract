Build a React animated effect called `TradingRound`: "Trading round".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/trading-round.json
```

It writes `components/effects/trading-round.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A short playable round with made-up money: four made-up companies, a feed of news and rumours that may be denied, buy and sell buttons that move the price, live ink charts, a countdown and a result.

## How it works

Written for this library by the designlang author; no third-party code. designlang effects: Trading round. Reworked from one of our own sites. A short game you can play in a page: a made-up cash balance, four made-up companies, and a feed of news and rumours. Some rumours are confirmed later and some are denied. Buying pushes a price up and selling pushes it down, each company has a small ink chart that grows as the clock runs, and when the time is up you get your result and what you did with each story. The whole round is worked out from `seed`, so the same seed is the same round.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TradingRound`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TradingRoundProps = {
  /** Which round to play. The same number is always the same stories and prices. */
  seed?: number
  /** How long the round lasts, in seconds. */
  seconds?: number
  /** The made-up money you start with. One order is a tenth of it. */
  cash?: number
  /** Start the clock as soon as it appears, without waiting for the button. */
  autoStart?: boolean
  /** How far the ink of the charts strays from a clean line. 0 is clean. */
  roughness?: number
  /** Colour of the wash under each chart and of the dot at its end. Any CSS colour. */
  accent?: string
  /** A short name for the game, read to screen readers and shown at the top. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `TradingRound`: `seed = 1`, `seconds = 45`, `cash = 10000`, `autoStart = false`, `roughness = 2`, `accent = "var(--primary)"`, `label = "Trading round"`

## Settings

Each of these is a prop, with this range and default:

- `seed` (Round): a number from 1 to 12 in steps of 1. Default 1.
- `seconds` (Length, seconds): a number from 20 to 90 in steps of 5. Default 45.
- `autoStart` (Start by itself): true or false. Default false.
- `roughness` (Ink roughness): a number from 0 to 5 in steps of 0.5. Default 2.
- `accent` (Chart colour): a CSS colour, by default a theme variable. Default "var(--primary)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TradingRound {...props} autoStart />
<TradingRound {...props} className="mt-10" />
```

## Keyboard and screen readers

Start, Buy, Sell and Play again are real buttons with full names, reached with Tab and pressed with Enter or Space; when the screen changes, focus moves to its heading. A polite live region reads each story, each of your trades with the new cash balance, the time and your total every 15 seconds, and the result, never every price change. Rises and falls carry an arrow, a sign and a spoken word, and a denied rumour is struck through and labelled. The charts are decoration and the result chart has a text summary. The clock stops while the game is off screen or the tab is hidden. With reduced motion the round still plays: the charts are stepped lines that redraw once every two seconds, the ink holds still and nothing slides.

## Done when

- The file exports `TradingRound` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
