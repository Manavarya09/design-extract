import * as React from "react"

import { MoneyHome, type MoneyActivity } from "../money-home"

const START: MoneyActivity[] = [
  { id: "1", title: "Fernhill Market", detail: "Groceries, 9:12", amount: "-$42.10", icon: "bag" },
  { id: "2", title: "Dara Whitlock", detail: "Rent share, yesterday", amount: "+$640.00", incoming: true, icon: "user" },
  { id: "3", title: "Northline Rail", detail: "Travel, yesterday", amount: "-$18.50", icon: "truck" },
]

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function MoneyHomeDemo() {
  const [tab, setTab] = React.useState("home")
  const [range, setRange] = React.useState("1m")
  const [hidden, setHidden] = React.useState(false)
  const [cents, setCents] = React.useState(842055)
  const [activity, setActivity] = React.useState(START)

  // Top up adds $50 and shows it at the head of the list.
  const topUp = () => {
    setCents((c) => c + 5000)
    setActivity((list) => [{ id: `t${list.length}`, title: "Top up", detail: "From card ending 9024, now", amount: "+$50.00", incoming: true, icon: "plus" as const }, ...list].slice(0, 3))
  }

  return <MoneyHome balance={money(cents)} hidden={hidden} onHiddenChange={setHidden} range={range} onRangeChange={setRange} activity={activity} onTopUp={topUp} tab={tab} onTabChange={setTab} />
}
