import * as React from "react"

import { MoneyHome, type MoneyHomeActivity } from "../money-home"

const START: MoneyHomeActivity[] = [
  { id: "1", title: "Fernhill Market", detail: "Groceries · Today, 9:12", amount: "-$42.10", icon: "bag" },
  { id: "2", title: "Dara Whitlock", detail: "Rent share · Yesterday", amount: "+$640.00", incoming: true, icon: "user" },
  { id: "3", title: "Northline Rail", detail: "Travel · Yesterday", amount: "-$18.50", icon: "truck" },
  { id: "4", title: "Lumen Power", detail: "Bills · 3 December", amount: "-$86.24", icon: "bolt" },
  { id: "5", title: "Quill and Co", detail: "Salary · 1 December", amount: "+$3,150.00", incoming: true, icon: "wallet" },
]

const money = (cents: number) => `$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

export default function MoneyHomeDemo() {
  const [tab, setTab] = React.useState("home")
  const [unread, setUnread] = React.useState(true)
  const [cents, setCents] = React.useState(842055)
  const [activity, setActivity] = React.useState(START)

  // Top up adds $50; Send pays $20 to a friend. Both show at the head of the list.
  const act = (id: string) => {
    if (id === "top-up") {
      setCents((c) => c + 5000)
      setActivity((list) => [{ id: `t${list.length}`, title: "Top up", detail: "From card ending 9024 · Just now", amount: "+$50.00", incoming: true, icon: "plus" }, ...list])
    }
    if (id === "send" && cents >= 2000) {
      setCents((c) => c - 2000)
      setActivity((list) => [{ id: `s${list.length}`, title: "Ines Calloway", detail: "Sent · Just now", amount: "-$20.00", icon: "send" }, ...list])
    }
  }

  return (
    <MoneyHome
      balance={money(cents)}
      activity={activity}
      unread={unread}
      onBell={() => setUnread(false)}
      onAction={act}
      tab={tab}
      onTabChange={setTab}
    />
  )
}
