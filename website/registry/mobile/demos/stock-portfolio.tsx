import * as React from "react"

import { StockPortfolio } from "../stock-portfolio"

export default function StockPortfolioDemo() {
  const [range, setRange] = React.useState("1d")
  const [scrub, setScrub] = React.useState<number | undefined>(18)
  const [cash, setCash] = React.useState(2480)

  return (
    <StockPortfolio
      range={range}
      onRangeChange={(id) => {
        setRange(id)
        setScrub(undefined)
      }}
      scrub={scrub}
      onScrub={setScrub}
      cash={cash}
      onBuy={() => setCash((c) => Math.max(0, c - 500))}
      onSell={() => setCash((c) => c + 500)}
    />
  )
}
