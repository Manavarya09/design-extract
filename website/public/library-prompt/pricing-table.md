Build a React website section called `PricingTable`: "Pricing table with monthly and yearly".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

Three plans with a monthly and yearly switch, the saving worked out, and one plan raised.

## How it works

Written for the pack; no third-party code. The billing switch is a pair of real radio inputs, so the arrow keys, Space and form submission all work without extra script.

## Stack and conventions

- React 19 with TypeScript and Tailwind CSS 4. One file, one exported component, named exactly as above.
- It is a client component: the file starts with `"use client"`.
- Follow the shadcn/ui conventions: a `cn()` class helper, `className` passed through, composition over configuration.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PricingPlan = {
  name: string
  description: string
  /** Price per month when billed monthly, and per month when billed yearly. */
  monthly: string
  yearly: string
  features: string[]
  cta: { label: string; href: string }
  /** One plan can be picked out. */
  featured?: boolean
  badge?: string
}

export type PricingTableProps = {
  title?: string
  description?: string
  yearlyNote?: string
  plans?: PricingPlan[]
  /** What every plan includes, set under the plans. */
  included?: string[]
  defaultBilling?: "monthly" | "yearly"
  className?: string
}
```

## Keyboard and screen readers

The switch is a pair of radio buttons: Tab reaches it, the arrow keys change it. The new price and saving are announced.

## Done when

- The file exports `PricingTable` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- It fits a 360px-wide screen with no sideways scrolling, and a 1280px one without stretching.
- Everything a pointer can do, the keyboard can do, with a visible focus ring.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
