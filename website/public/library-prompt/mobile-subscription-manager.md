Build a React Native mobile app screen called `SubscriptionManager`: "Subscription manager".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-subscription-manager.json
```

It writes `components/mobile/subscription-manager.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

An overview of subscriptions: the monthly total set very large with the cents beside it and the next renewal in a chip, a line across this month with each renewal as a monogram at its date and a marker for today, the subscriptions as rows with a monogram tile, plan, price and renewal date, one flagged as going up in price and one as unused for 30 days with a Cancel button, and a bar chart of the year's spending with this month picked out.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `SubscriptionManager`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type Subscription = {
  id: string
  name: string
  /** Two letters for the tile: "CN". */
  monogram: string
  plan: string
  /** Charged each month. */
  price: number
  /** The day of this month it renews on, from 1. */
  day: number
  /** A warning to show under the row: the price is rising, or it has gone unused. */
  flag?: { kind: "price"; text: string } | { kind: "unused"; text: string }
  cancelled?: boolean
}

export type SubscriptionManagerProps = {
  title?: string
  /** Put before every amount: "$". */
  currency?: string
  /** The month on show, such as "December", and how many days it has. */
  month?: string
  /** Short, for dates in the rows: "Dec". */
  monthShort?: string
  days?: number
  /** Today's day of the month. */
  today?: number
  subscriptions?: Subscription[]
  /** What was spent in each month of the year so far, oldest first. The last is this month. */
  yearly?: number[]
  onCancel?: (id: string) => void
  onAdd?: () => void
  onOpen?: (id: string) => void
}
```

Defaults, when a prop is left out:

- `SubscriptionManager`: `title = "Subscriptions"`, `currency = "$"`, `month = "December"`, `monthShort = "Dec"`, `days = 31`, `today = 8`, `subscriptions = SUBSCRIPTIONS`, `yearly = YEARLY`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SubscriptionManager subscriptions={subs} onCancel={…} onOpen={…} />
```

## Screen readers and touch

The monthly total reads as one amount. The renewal line is an image that lists each subscription and its date, and the yearly chart is an image named with the year's total. Each row is a button that reads the name, plan, price and renewal date, or that it is cancelled. The warnings are in words, not only colour, and Cancel names the subscription it ends. Every control is at least 44 points.

## Done when

- The file exports `SubscriptionManager` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
