import * as React from "react"

import { SpendingInsights, type SpendCategory } from "../spending-insights"

// Three months of made-up spending, newest last. The open month is set against the same days of the month before.
const MONTHS: { month: string; through: number; daysLeft: string; categories: SpendCategory[] }[] = [
  {
    month: "October 2026",
    through: 1,
    daysLeft: "Month closed",
    categories: [
      { id: "groceries", name: "Groceries", icon: "bag", amount: 588.4, last: 602.15, count: 21 },
      { id: "dining", name: "Eating out", icon: "flame", amount: 541.2, last: 410.0, count: 19 },
      { id: "home", name: "Home and bills", icon: "home", amount: 905.0, last: 905.0, count: 6 },
      { id: "transport", name: "Transport", icon: "truck", amount: 196.3, last: 221.6, count: 28 },
      { id: "shopping", name: "Shopping", icon: "tag", amount: 452.9, last: 318.45, count: 12 },
      { id: "subs", name: "Subscriptions", icon: "music", amount: 84.97, last: 72.98, count: 5 },
    ],
  },
  {
    month: "November 2026",
    through: 1,
    daysLeft: "Month closed",
    categories: [
      { id: "groceries", name: "Groceries", icon: "bag", amount: 642.18, last: 588.4, count: 23 },
      { id: "dining", name: "Eating out", icon: "flame", amount: 486.5, last: 541.2, count: 17 },
      { id: "home", name: "Home and bills", icon: "home", amount: 912.0, last: 905.0, count: 6 },
      { id: "transport", name: "Transport", icon: "truck", amount: 238.75, last: 196.3, count: 31 },
      { id: "shopping", name: "Shopping", icon: "tag", amount: 371.2, last: 452.9, count: 9 },
      { id: "subs", name: "Subscriptions", icon: "music", amount: 84.97, last: 84.97, count: 5 },
    ],
  },
  {
    month: "December 2026",
    through: 0.26,
    daysLeft: "23 days left",
    categories: [
      { id: "groceries", name: "Groceries", icon: "bag", amount: 168.42, last: 151.3, count: 6 },
      { id: "dining", name: "Eating out", icon: "flame", amount: 132.9, last: 160.2, count: 5 },
      { id: "home", name: "Home and bills", icon: "home", amount: 455.0, last: 455.0, count: 3 },
      { id: "transport", name: "Transport", icon: "truck", amount: 61.2, last: 54.8, count: 9 },
      { id: "shopping", name: "Shopping", icon: "tag", amount: 214.6, last: 98.1, count: 3 },
      { id: "subs", name: "Subscriptions", icon: "music", amount: 32.98, last: 32.98, count: 2 },
    ],
  },
]

export default function SpendingInsightsDemo() {
  const [index, setIndex] = React.useState(1)
  const [selected, setSelected] = React.useState("groceries")
  const m = MONTHS[index]
  return (
    <SpendingInsights
      month={m.month}
      through={m.through}
      daysLeft={m.daysLeft}
      categories={m.categories}
      hasNext={index < MONTHS.length - 1}
      onPrevMonth={() => setIndex(Math.max(0, index - 1))}
      onNextMonth={() => setIndex(Math.min(MONTHS.length - 1, index + 1))}
      selected={selected}
      onSelect={setSelected}
    />
  )
}
