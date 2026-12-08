import * as React from "react"

import { SubscriptionManager, type Subscription } from "../subscription-manager"

const SUBSCRIPTIONS: Subscription[] = [
  { id: "ld", name: "Lingua Daily", monogram: "LD", plan: "Plus, monthly", price: 6.99, day: 3 },
  { id: "st", name: "Streamline TV", monogram: "ST", plan: "Premium, 4K", price: 15.49, day: 7, flag: { kind: "price", text: "Goes to $17.99 from 7 Jan" } },
  { id: "cn", name: "Cloudnest", monogram: "CN", plan: "2 TB storage", price: 9.99, day: 12 },
  { id: "pf", name: "Pulse Fitness", monogram: "PF", plan: "All classes", price: 24, day: 18, flag: { kind: "unused", text: "Last opened 9 Nov" } },
  { id: "in", name: "Inkwell Notes", monogram: "IN", plan: "Pro, monthly", price: 4.99, day: 24 },
  { id: "wm", name: "Waveform Music", monogram: "WM", plan: "Duo", price: 10.99, day: 29 },
]

// Cancel marks the subscription as ending, and the monthly total drops; press its row to bring it back.
export default function SubscriptionManagerDemo() {
  const [subs, setSubs] = React.useState(SUBSCRIPTIONS)
  const set = (id: string, cancelled: boolean) => setSubs((list) => list.map((s) => (s.id === id ? { ...s, cancelled } : s)))
  return <SubscriptionManager subscriptions={subs} onCancel={(id) => set(id, true)} onOpen={(id) => set(id, false)} />
}
