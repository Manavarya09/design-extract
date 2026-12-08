Build a React animated effect called `TravellingBorder`: "Travelling border".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/travelling-border.json
```

It writes `components/effects/travelling-border.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A card or button outline with a light going round it: a bright head and a fading tail that follow the rounded corners at one steady speed.

## How it works

At rest, and with reduced motion, it is a plain border. How it is drawn: an SVG rectangle with the element's own size and corner radius, stroked with dashes whose offset is animated. A rotating conic gradient was the other choice, but it sweeps at a constant angle from the centre, so on anything that is not square the light speeds up along the long sides and stretches at the corners. A dash on the outline itself keeps one length and one speed at any shape. The tail is a stack of dashes of growing length that all end at the head, each faint, so they add up to a fade.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TravellingBorder`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `primary`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type TravellingBorderProps = {
  /** Laps: 1 is one lap every four seconds, 2 is twice as fast. */
  speed?: number
  /** Length of one light with its tail, as a share of the whole outline. */
  length?: number
  /** Thickness of the light, in pixels. */
  thickness?: number
  /** How many lights go round, 1 to 3, evenly spaced. */
  count?: number
  /** Colour of the tail. Any CSS colour. */
  color?: string
  /** Colour of the bright head. */
  headColor?: string
  /** Run all the time, or only while pointed at or focused. */
  when?: "always" | "hover"
  /** The element to render: a div, a button, a link. */
  as?: React.ElementType
  className?: string
  children?: React.ReactNode
} & Omit<React.HTMLAttributes<HTMLElement>, "color"> &
```

Defaults, when a prop is left out:

- `TravellingBorder`: `speed = 1`, `length = 0.28`, `thickness = 1.5`, `count = 1`, `color = "var(--primary)"`, `headColor = "var(--ring)"`, `when = "always"`

## Settings

Each of these is a prop, with this range and default:

- `speed` (Speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `length` (Length, share of the outline): a number from 0.05 to 0.5 in steps of 0.01. Default 0.28.
- `count` (Lights): a number from 1 to 3 in steps of 1. Default 1.
- `thickness` (Thickness, px): a number from 1 to 4 in steps of 0.5. Default 1.5.
- `color` (Tail colour): a CSS colour, by default a theme variable. Default "var(--primary)".
- `headColor` (Head colour): a CSS colour, by default a theme variable. Default "var(--ring)".
- `when` (Runs): one of "always", "hover". Default "always".

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<TravellingBorder {...props} thickness={…} className="w-full max-w-[35rem] rounded-card bg-card p-11 text-card-foreground">
<TravellingBorder {...props} className="rounded-card bg-card p-7 text-card-foreground">
<TravellingBorder {...props} as="button" type="button" className="inline-flex h-11 items-center rounded-button bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offse…>
```

## Keyboard and screen readers

The light is a decorative drawing hidden from screen readers; the element is whatever you render it as, so a button stays a button with its focus ring. Set to run on hover, it also runs while the element has keyboard focus. With reduced motion it is a plain border.

## Done when

- The file exports `TravellingBorder` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
