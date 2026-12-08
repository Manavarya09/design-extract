Build a React animated effect called `FooterReveal`: "Footer reveal".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/footer-reveal.json
```

It writes `components/effects/footer-reveal.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

The page's last section lifts away to uncover a footer lying underneath, with a giant wordmark that runs faster as you scroll.

## How it works

The page's last section slides up and away, and the footer is found already lying underneath it: it sticks to the bottom of whatever scrolls the page while the section, with rounded lower corners, lifts off it. The footer's content rises a little as it is uncovered, and a giant wordmark runs across its foot, faster and in the direction of the scrolling. With reduced motion it is an ordinary footer below the content.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `FooterReveal`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FooterRevealProps = {
  /** Height of the footer that is uncovered, in pixels. Never taller than the scrolling area. */
  revealHeight?: number
  /** How far the footer's content rises while it is uncovered, in pixels. */
  parallax?: number
  /** The word that runs across the foot of the footer. Empty leaves it out. */
  wordmark?: string
  /** Speed of the wordmark when nothing is scrolling, in pixels a second. */
  speed?: number
  /** How much of the scrolling speed is added to the wordmark. 0 ignores scrolling. */
  influence?: number
  /** Radius of the page's lower corners, in pixels. */
  radius?: number
  /** What the footer holds above the wordmark: links, an address, a button. */
  footer?: React.ReactNode
  className?: string
  /** The page: everything that slides away to uncover the footer. */
  children?: React.ReactNode
}
```

Defaults, when a prop is left out:

- `FooterReveal`: `revealHeight = 440`, `parallax = 80`, `wordmark = "Northlight"`, `speed = 60`, `influence = 0.6`, `radius = 36`

## Settings

Each of these is a prop, with this range and default:

- `wordmark` (Wordmark): text. Default "Northlight".
- `revealHeight` (Footer height, px): a number from 360 to 560 in steps of 10. Default 440.
- `parallax` (Footer rise, px): a number from 0 to 200 in steps of 10. Default 80.
- `speed` (Wordmark speed, px a second): a number from 0 to 240 in steps of 10. Default 60.
- `influence` (Scroll speed added): a number from 0 to 2 in steps of 0.1. Default 0.6.
- `radius` (Corner radius, px): a number from 0 to 72 in steps of 4. Default 36.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FooterReveal {...props} revealHeight={…} footer={…}>
<FooterReveal {...props} footer={…}>
```

## Keyboard and screen readers

The page and the footer are ordinary content in reading order; the running wordmark is decoration and hidden from screen readers. Tabbing to a footer link scrolls to the end so it can be seen. With reduced motion it is a plain footer below the content and the wordmark stays still.

## Done when

- The file exports `FooterReveal` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
