Build a React animated effect called `ScriptedCard`: "Scripted card".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/scripted-card.json
```

It writes `components/effects/scripted-card.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A pinned section where scrolling moves one card through a script: it goes to one side, turns a quarter turn, holds beside a panel of figures, then returns and grows as the background darkens.

## How it works

Written for this library by the designlang author; no third-party code. designlang effects: Scripted card. Reworked from one of our own sites. It starts beside the opening words, travels to one side while it turns a quarter turn, holds upright beside a panel of figures, then turns back, returns to the centre and grows while the background goes dark and the closing words arrive. Follows whatever scrolls it, a box or the window.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `ScriptedCard`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `primary`, `primary-foreground`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type ScriptedCardFigure = {
  /** The figure, set large. Keep it to a few characters. */
  value: string
  /** What the figure counts. */
  label: string
  /** One more line under it. */
  note?: string
}

export type ScriptedCardProps = {
  /** The side the card travels to. The opening words sit on this side, the figures on the other. */
  side?: "left" | "right"
  /** How long the script lasts, in heights of the scrolling area. */
  distance?: number
  /** How large the card is at the end. 1 is the size it starts at. */
  grow?: number
  /** The name printed on the drawn card. */
  holder?: string
  /** The name of the club printed on the drawn card. */
  club?: string
  /** A short line above the opening headline. */
  eyebrow?: string
  /** The opening headline. */
  title?: string
  /** A sentence or two under it. */
  body?: string
  /** The heading over the figures. */
  figuresTitle?: string
  /** The figures the card holds beside. Three read best. */
  figures?: ScriptedCardFigure[]
  /** The closing headline, shown on the dark background. */
  closingTitle?: string
  /** A line under it. */
  closingBody?: string
  /** A link or button under the closing words. */
  action?: React.ReactNode
  /** Your own card, in place of the drawn one. Drawn 20em wide by 12.6em tall. */
  card?: React.ReactNode
  className?: string
}
```

Defaults, when a prop is left out:

- `ScriptedCard`: `side = "left"`, `distance = 3`, `grow = 1.5`, `holder = "Mina Okafor"`, `club = "Fernhill Baths"`, `eyebrow = "Membership"`, `title = "One card for every pool in town."`, `body = "Swim at any of our six pools on the same card. Tap it at the gate and walk in."`, `figuresTitle = "What the card gets you"`, `figures = DEFAULT_FIGURES`, `closingTitle = "Pick yours up at any front desk."`, `closingBody = "It takes two minutes and a photo."`

## Settings

Each of these is a prop, with this range and default:

- `side` (Card travels to): one of "left", "right". Default "left".
- `distance` (Scroll length, heights of the view): a number from 1.5 to 5 in steps of 0.25. Default 3.
- `grow` (Size at the end): a number from 1 to 2 in steps of 0.05. Default 1.5.
- `holder` (Name on the card): text. Default "Mina Okafor".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<ScriptedCard {...props} distance={…} />
<ScriptedCard {...props} action={find} />
```

## Keyboard and screen readers

The opening words, the figures and the closing words are ordinary headings, a list and a link in reading order, so a screen reader gets all of them whatever the scroll position; the card is announced once as a picture with the holder's name. Nothing needs a pointer: it follows the scroll position of the page or box it is in, and tabbing to the closing link scrolls it into view. With reduced motion nothing pins or moves: the words and the card, the figures and the dark closing block are laid out one after the other.

## Done when

- The file exports `ScriptedCard` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
