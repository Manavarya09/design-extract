Build a React animated effect called `FillingHeadline`: "Filling headline".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/filling-headline.json
```

It writes `components/effects/filling-headline.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A very large outlined headline whose letters fill with a violet-to-lime gradient, line by line, as it is scrolled through view, while the lines slide against each other.

## How it works

It follows whatever scrolls it. With reduced motion it is filled.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `FillingHeadline`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `primary`, `muted-foreground`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type FillingHeadlineProps = {
  /** The headline. A | starts a new line. */
  text?: string
  /** Colour the fill starts with. Any CSS colour. */
  fillFrom?: string
  /** Colour of the fill's leading edge. */
  fillTo?: string
  /** Colour of the outlined letters. */
  outlineColor?: string
  /** Colour inside the letters before they fill: the colour of what is behind the headline. */
  backColor?: string
  /** Thickness of the outline, in pixels. */
  outline?: number
  /** Share of the scrolling area's height the headline crosses while it fills, from 0.2 to 0.9. */
  range?: number
  /** Pixels each line slides sideways while it fills; alternate lines go opposite ways. */
  slide?: number
  /** Largest letter size, in pixels. The headline shrinks to fit its box. */
  size?: number
  /** Where the lines sit in the box. */
  align?: "left" | "centre"
  /** Fill and empty on a loop instead of following the scrolling. */
  autoplay?: boolean
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
}
```

Defaults, when a prop is left out:

- `FillingHeadline`: `text = "Slow work|sharp ideas|long view"`, `fillFrom = "var(--primary)"`, `fillTo = "var(--ring)"`, `outlineColor = "var(--muted-foreground)"`, `backColor = "var(--background)"`, `outline = 1.5`, `range = 0.5`, `slide = 60`, `size = 150`, `align = "left"`, `autoplay = false`

## Settings

Each of these is a prop, with this range and default:

- `text` (Text, | for a new line): text. Default "Slow work|sharp ideas|long view".
- `slide` (Sideways slide, px): a number from 0 to 200 in steps of 10. Default 60.
- `range` (Fills over this share of the view): a number from 0.2 to 0.9 in steps of 0.05. Default 0.5.
- `outline` (Outline, px): a number from 0.5 to 4 in steps of 0.5. Default 1.5.
- `fillFrom` (Fill starts): a CSS colour, by default a theme variable. Default "var(--primary)".
- `fillTo` (Fill ends): a CSS colour, by default a theme variable. Default "var(--ring)".
- `outlineColor` (Outline colour): a CSS colour, by default a theme variable. Default "var(--muted-foreground)".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<FillingHeadline {...rest} autoplay align="centre" size={168} slide={…} />
<FillingHeadline {...rest} />
```

## Keyboard and screen readers

Screen readers get the headline once, as one heading; the outlined and filled letters are hidden from them. Nothing here takes focus. With reduced motion the headline is shown filled and does not slide.

## Done when

- The file exports `FillingHeadline` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
