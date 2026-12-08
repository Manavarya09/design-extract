Build a React animated effect called `TuckingBar`: "Tucking bar".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/tucking-bar.json
```

It writes `components/effects/tucking-bar.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A floating top bar that tucks into a narrower pill once the page scrolls, with a menu button that crosses into an X and opens a blurred sheet of links on narrow screens.

## How it works

Written for this library by the designlang author; no third-party code. designlang effects: Tucking bar. Reworked from one of our own sites. A top bar that floats over the page as a wide pill. Once the page has scrolled a little it tucks: the two ends of the pill slide in, it rides a few pixels higher and its contents close up. Where there is no room for the links they move into a blurred sheet behind a menu button whose three lines cross into an X. Nothing but transform and opacity moves.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TuckingBar`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TuckingBarLink = { label: string; href: string }

export type TuckingBarProps = {
  /** The name or mark at the left end. */
  brand?: React.ReactNode
  /** Where the brand links to. */
  home?: string
  /** The links in the middle, and in the sheet on a narrow bar. */
  links?: TuckingBarLink[]
  /** The button at the right end. Null leaves it out. */
  action?: TuckingBarLink | null
  /** How far the page scrolls before the bar tucks, in pixels. */
  tuckAfter?: number
  /** The share of its width the bar keeps once tucked. 1 never narrows. */
  tuck?: number
  /** Seconds the tuck takes. */
  duration?: number
  /** The widest the bar gets, in pixels. */
  width?: number
  /** Links in the bar, a menu button with a sheet, or whichever fits. */
  layout?: "auto" | "links" | "menu"
  /** Blur what passes behind the bar and the sheet. */
  glass?: boolean
  /** Shown at the foot of the sheet, under the links. */
  menuExtra?: React.ReactNode
  /** Accessible name of the navigation. */
  label?: string
  className?: string
}
```

Defaults, when a prop is left out:

- `TuckingBar`: `home = "#top"`, `links = DEFAULT_LINKS`, `action = { label: "Book a visit", href: "#book" }`, `tuckAfter = 40`, `tuck = 0.78`, `duration = 0.5`, `width = 880`, `layout = "auto"`, `glass = true`, `label = "Main"`

## Settings

Each of these is a prop, with this range and default:

- `tuckAfter` (Tucks after scrolling, px): a number from 0 to 200 in steps of 10. Default 40.
- `tuck` (Width kept when tucked): a number from 0.7 to 1 in steps of 0.02. Default 0.78.
- `duration` (Tuck, seconds): a number from 0.2 to 1.2 in steps of 0.05. Default 0.5.
- `layout` (Links): one of "auto", "links", "menu". Default "auto".
- `glass` (Blur what is behind): true or false. Default true.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TuckingBar {...props} menuExtra={…} />
```

## Keyboard and screen readers

The bar is a labelled navigation of ordinary links. The menu button says whether the sheet is open and names what it controls; the sheet's links cannot be reached while it is closed, Escape closes it and returns focus to the button, and tabbing on past it closes it too. With reduced motion the bar and the sheet change state at once, with nothing sliding.

## Done when

- The file exports `TuckingBar` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
