Build a React animated effect called `CardDeck`: "Card deck".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/card-deck.json
```

It writes `components/effects/card-deck.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A fanned pile of cards: drag or flick the top one aside and it tucks in at the back, or tap a card that peeks out to bring it forward.

## How it works

A pile of cards, fanned so the ones beneath peek out. Drag or flick the top card to either side and it flies off, tucks in at the back of the pile, and the rest move up. Buttons and the arrow keys do the same. The pile can also be fanned up and to the right, leaning back in depth, and a tap on any card that peeks out brings that one to the front.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `CardDeck`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `muted-foreground`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type CardDeckProps = {
  /** The cards, top first. Children are used when this is not given. */
  cards?: React.ReactNode[]
  /** How many cards show beneath the top one. */
  visible?: number
  /** How far each card beneath is shifted, in pixels. */
  offset?: number
  /** How much the cards beneath are turned, in degrees. */
  fan?: number
  /** How far the top card must be dragged to be thrown, in pixels. */
  threshold?: number
  /** Thrown cards go to the back of the pile; when off, the deck ends at its last card. */
  loop?: boolean
  /** Which way the pile is stacked: the cards beneath show below, above, or up and to the right, leaning back in depth. */
  stack?: "down" | "up" | "corner"
  /** A tap on a card that peeks out brings it to the front. */
  tapToFront?: boolean
  /** The widest the cards get, in pixels. The space either side is where a thrown card flies. */
  maxWidth?: number
  /** Deal the next card by itself every couple of seconds, while nobody is using the deck. */
  autoplay?: boolean
  /** Show the Previous and Next buttons and the position. */
  controls?: boolean
  /** Accessible name of the deck. */
  label?: string
  className?: string
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `CardDeck`: `visible = 3`, `offset = 14`, `fan = 3`, `threshold = 110`, `loop = true`, `stack = "down"`, `tapToFront = true`, `maxWidth = 448`, `autoplay = false`, `controls = true`, `label = "Cards"`

## Settings

Each of these is a prop, with this range and default:

- `visible` (Cards showing beneath): a number from 1 to 4 in steps of 1. Default 3.
- `offset` (Offset, px): a number from 4 to 28 in steps of 1. Default 14.
- `fan` (Fan, degrees): a number from 0 to 8 in steps of 0.5. Default 3.
- `threshold` (Drag needed to throw, px): a number from 40 to 240 in steps of 10. Default 110.
- `stack` (Pile shows): one of "down", "up", "corner". Default "down".
- `tapToFront` (A tap brings a card beneath forward): true or false. Default true.
- `loop` (Thrown cards return to the back): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<CardDeck label="What clinics say" {...props} cards={cards} autoplay controls={false} offset={22} fan={4} maxWidth={560} className="px-8 py-4" />
<CardDeck label="What clinics say" {...props} cards={cards} className="mt-12 px-6 py-2" />
```

## Keyboard and screen readers

Only the top card is exposed to screen readers; the position is announced politely as "Card 2 of 5". Previous and Next are real buttons, and Left and Right work when the deck has focus; tapping a card beneath is a pointer shortcut for the same buttons. With reduced motion cards change at once, with no flight and no following the pointer.

## Done when

- The file exports `CardDeck` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
