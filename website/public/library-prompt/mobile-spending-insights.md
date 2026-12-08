Build a React Native mobile app screen called `SpendingInsights`: "Spending insights".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-spending-insights.json
```

It writes `components/mobile/spending-insights.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

A month of spending: a month switcher, the total set very large with the change from last month, a budget line marked with how far through the month it is, a ring of categories with the chosen one drawn thicker and its share in the middle, and a row for each category with its icon, amount, a bar against the largest and its change from last month.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the category ring and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `SpendingInsights`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type SpendCategory = {
  id: string
  name: string
  icon: IconName
  /** Spent this month. */
  amount: number
  /** Spent in the same category last month. */
  last: number
  /** How many payments. */
  count: number
}

export type SpendingInsightsProps = {
  /** "November 2026". */
  month?: string
  onPrevMonth?: () => void
  onNextMonth?: () => void
  /** False on the current month, so there is nothing after it. */
  hasNext?: boolean
  budget?: number
  /** How far through the month it is, from 0 to 1. */
  through?: number
  /** "9 days left". */
  daysLeft?: string
  categories?: SpendCategory[]
  /** The id of the category on show in the middle of the ring. */
  selected?: string
  onSelect?: (id: string) => void
  currency?: string
  onBack?: () => void
  onMore?: () => void
}
```

Defaults, when a prop is left out:

- `SpendingInsights`: `month = "November 2026"`, `hasNext = false`, `budget = 3400`, `through = 0.7`, `daysLeft = "9 days left"`, `categories = CATEGORIES`, `selected = "groceries"`, `currency = "$"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<SpendingInsights month={m.month} through={m.through} daysLeft={m.daysLeft} categories={m.categories} hasNext={…} onPrevMonth={…} onNextMonth={…} selected={selected} onSelect={setSelected} />
```

## Screen readers and touch

The total reads its amount against the budget. The ring is an image whose label lists every category's share, which the rows also give. The rows are a radio group; each reads its name, amount, number of payments and change from last month, and the chosen one is marked as checked. The next month button is marked disabled on the current month. Every control is at least 44 points.

## Done when

- The file exports `SpendingInsights` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
