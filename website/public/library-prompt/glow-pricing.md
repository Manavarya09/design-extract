Build a React animated effect called `GlowPricing`: "Glow pricing".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/glow-pricing.json
```

It writes `components/effects/glow-pricing.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

Three plans with a monthly or yearly switch that rolls each price digit by digit, a raised featured plan with light travelling its border, and a comparison that eases open.

## How it works

Switching rolls each price digit by digit, like an odometer, and shows what a year saves. The featured plan stands a little raised, with a slow light travelling along its one-pixel border. Each plan's features are ticked with check marks that draw themselves when the section comes into view, and a button opens a compact comparison table in place, its height easing open. With reduced motion the prices change at once, the light is a plain border and every check is already drawn.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file; the main component is named exactly as above, and its parts are listed below.
- It is a client component: the file starts with `"use client"`.
- No animation library: CSS, the Web Animations API, canvas or SVG as the effect needs.
- The file exports `TIDELINE_PLANS`, `TIDELINE_COMPARE`, `GlowPricing`, used together as shown under "How it is used".
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Plan = {
  name: string
  blurb: string
  /** Price a seat each month, billed monthly. */
  monthly: number
  features: string[]
  cta: string
}

export type CompareRow = { label: string; values: [string | boolean, string | boolean, string | boolean] }

export type GlowPricingProps = {
  plans?: Plan[]
  compare?: CompareRow[]
  /** The plan that is raised and lit: 1, 2 or 3. */
  featured?: number
  /** Percent off when billed yearly. */
  discount?: number
  /** Laps of the border light: 1 is one lap every six seconds. */
  lightSpeed?: number
  /** Colour of the border light, the check marks and the saving. Any CSS colour. */
  accent?: string
  /** Open with yearly billing chosen. */
  startYearly?: boolean
  className?: string
}
```

Defaults, when a prop is left out:

- `GlowPricing`: `plans = TIDELINE_PLANS`, `compare = TIDELINE_COMPARE`, `featured = 2`, `discount = 20`, `lightSpeed = 1`, `accent = "var(--primary)"`, `startYearly = false`

## Settings

Each of these is a prop, with this range and default:

- `featured` (Featured plan): one of 1, 2, 3. Default 2.
- `discount` (Yearly discount, percent): a number from 0 to 40 in steps of 5. Default 20.
- `lightSpeed` (Border light speed): a number from 0.2 to 3 in steps of 0.1. Default 1.
- `accent` (Accent): a CSS colour, by default a theme variable. Default "var(--primary)".
- `startYearly` (Start on yearly): true or false. Default false.

## Motion rules

- With `prefers-reduced-motion: reduce` it shows a still, finished state and nothing runs by itself.
- It stops when it is off screen or the tab is hidden, and cleans up every timer, listener and frame loop when it unmounts.
- It never moves keyboard focus and never blocks the content it decorates.

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<GlowPricing {...props} />
```

## Keyboard and screen readers

The billing switch is a pair of real radio buttons in a labelled group, so arrow keys work, and the change is announced. Each price is read as plain text while the rolling digits are hidden. The comparison button says whether it is open, and the table has headers for plans and features. With reduced motion prices change at once and the border light is off.

## Done when

- The file exports `TIDELINE_PLANS`, `TIDELINE_COMPARE`, `GlowPricing` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- With reduced motion it behaves as described above, and with motion it matches the numbers above when timed.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
