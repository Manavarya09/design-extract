Build a React Native mobile app screen called `MoneyHome`: "Money home".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## What it is

A banking home built around the balance: the amount set large with its cents dropped back, the change over the picked range, a smooth balance chart with a marked end point, a range control, three actions, the month's spending as one segmented bar against the budget, and recent payments.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the balance chart and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- Take every colour from the theme, never a literal value. The theme provides these as CSS variables and Tailwind colours: `background`, `foreground`, `card`, `card-foreground`, `popover`, `popover-foreground`, `primary`, `primary-foreground`, `secondary`, `secondary-foreground`, `muted`, `muted-foreground`, `accent`, `accent-foreground`, `border`, `input`, `ring`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type MoneyRange = { id: string; label: string; /** The balance over the range, oldest first, in whole currency units. */ points: number[]; /** What the change is measured against: "this week". */ note: string }

export type MoneyCategory = { id: string; label: string; /** In whole currency units. */ amount: number }

export type MoneyActivity = {
  id: string
  title: string
  /** A second line, such as "Groceries, 9:12". */
  detail: string
  /** Already formatted, with its sign: "-$42.10" or "+$640.00". */
  amount: string
  incoming?: boolean
  icon?: IconName
}

export type MoneyTab = { id: string; label: string; icon: IconName }

export type MoneyHomeProps = {
  name?: string
  initials?: string
  /** Shown big, split at the decimal point: "$8,420.55". */
  balance?: string
  /** Hide the balance behind dots. */
  hidden?: boolean
  onHiddenChange?: (hidden: boolean) => void
  ranges?: MoneyRange[]
  /** The id of the range the chart shows. */
  range?: string
  onRangeChange?: (id: string) => void
  /** The currency sign, for the chart's change and the categories. */
  currency?: string
  spendingTitle?: string
  /** Up to four are drawn in the bar, largest first. */
  categories?: MoneyCategory[]
  /** The month's budget, for the line under the bar. */
  budget?: number
  activity?: MoneyActivity[]
  onActivityPress?: (id: string) => void
  onSend?: () => void
  onRequest?: () => void
  onTopUp?: () => void
  onSeeAll?: () => void
  onProfile?: () => void
  tabs?: MoneyTab[]
  tab?: string
  onTabChange?: (id: string) => void
}
```

## Screen readers and touch

The chart and the spending bar are images whose labels read their numbers, and the numbers are also written out. The range control is a tab list that marks the open range. The eye button says what it will do and the balance is announced when it changes. Each payment reads as one line that says who, when, and whether money was paid or received. Every control is at least 44 points.

## Done when

- The file exports `MoneyHome` and nothing else that a caller needs to know about, besides its types.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show a short example of it in use, with believable content.
