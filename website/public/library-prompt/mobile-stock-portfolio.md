Build a React Native mobile app screen called `StockPortfolio`: "Stock portfolio".

Read this whole brief before writing code. It describes the result precisely; where it does not say something, choose what a careful product designer would, and keep it restrained.

## Quickest route

If the project already uses shadcn/ui with NativeWind, the finished original is one command away:

```bash
npx shadcn@latest add https://designlang.app/r/mobile-stock-portfolio.json
```

It writes `components/mobile/stock-portfolio.tsx`. Use the brief below when you cannot install it, or to rebuild or change it; either way the result must match this description.

## What it is

An investing home built around the total: the value set very large with today's change as a chip, a smooth area chart with a marker that reads the value at a chosen point, a range switch from one day to all time, invested and cash figures, holdings as rows with a sparkline each, and a Sell and Buy foot.

## How it works

A React Native screen styled with NativeWind class names. Needs react-native-svg, for the chart, the sparklines and the icons in ./lib/icons.

## Stack and conventions

- React Native with TypeScript, styled with NativeWind (Tailwind classes on native views).
- `react-native-svg` for the drawn parts. No other packages.
- One file, one exported screen component. It must look right on a 390 by 844 point phone, and respect the safe areas.
- The file exports `StockPortfolio`.
- Take every colour from the theme, never a literal value: the theme's CSS variables, as Tailwind colours (`bg-primary`, `text-muted-foreground`, `border-border`). The original reads `background`, `foreground`, `card`, `card-foreground`, `primary`, `primary-foreground`, `muted`, `muted-foreground`, `border`. It must look right in a light theme and a dark one.
- Copy in plain, direct English. No emoji. People are shown as initials, not photographs.

## Props

Keep this public shape, including the names and the defaults the comments give:

```ts
export type PortfolioRange = {
  id: string
  /** The words on the switch: "1D". */
  label: string
  /** Said by screen readers and under the total: "Today", "Past week". */
  name: string
  /** The portfolio's value at each point, oldest first. The last is now. */
  values: number[]
  /** When each value was taken, as shown at the scrub marker: "11:30 am". */
  times: string[]
}

export type Holding = {
  id: string
  ticker: string
  name: string
  shares: number
  /** The value of the shares held, in dollars. */
  value: number
  /** Today's change, as a share: 0.0231 is up 2.31 percent. */
  change: number
  /** A few recent prices for the sparkline, oldest first. */
  trend: number[]
}

export type StockPortfolioProps = {
  title?: string
  /** The total value now, in dollars. */
  value?: number
  ranges?: PortfolioRange[]
  /** The id of the range that is shown. */
  range?: string
  onRangeChange?: (id: string) => void
  /** Which point of the chart the marker sits on. The last point when left out. */
  scrub?: number
  onScrub?: (index: number) => void
  holdings?: Holding[]
  onPickHolding?: (id: string) => void
  /** Cash ready to invest, in dollars. */
  cash?: number
  initials?: string
  onProfile?: () => void
  onSearch?: () => void
  onBuy?: () => void
  onSell?: () => void
}
```

Defaults, when a prop is left out:

- `StockPortfolio`: `title = "Portfolio"`, `value = 84213.57`, `ranges = RANGES`, `range = "1d"`, `holdings = HOLDINGS`, `cash = 2480.0`, `initials = "AV"`

## How it is used

The demo composes it like this (props as written; `{…}` stands for content, icons or handlers):

```tsx
<StockPortfolio range={range} onRangeChange={…} scrub={scrub} onScrub={setScrub} cash={cash} onBuy={…} onSell={…} />
```

## Screen readers and touch

The chart is one image whose label reads the range, the start and end values, the low and high, and the marked point. Pressing a column of the chart moves the marker, and each column names the time it shows. The range switch is a tab list that marks the open range. Each holding is one button that reads its name, shares, value and change in words, so up and down never rely on colour. Every control is at least 44 points.

## Done when

- The file exports `StockPortfolio` and its types, with the props above.
- Text has a contrast of at least 4.5:1 against what is behind it; large text and the edges of controls at least 3:1, in a light theme and a dark one.
- No literal colours, no new dependencies beyond those named, no leftover console output.

Then show it in use the way "How it is used" does, with believable content.
