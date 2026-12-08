// designlang mobile: Subscription manager.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon } from "./lib/icons"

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

const SUBSCRIPTIONS: Subscription[] = [
  { id: "ld", name: "Lingua Daily", monogram: "LD", plan: "Plus, monthly", price: 6.99, day: 3 },
  { id: "st", name: "Streamline TV", monogram: "ST", plan: "Premium, 4K", price: 15.49, day: 7, flag: { kind: "price", text: "Goes to $17.99 from 7 Jan" } },
  { id: "cn", name: "Cloudnest", monogram: "CN", plan: "2 TB storage", price: 9.99, day: 12 },
  { id: "pf", name: "Pulse Fitness", monogram: "PF", plan: "All classes", price: 24, day: 18, flag: { kind: "unused", text: "Last opened 9 Nov" } },
  { id: "in", name: "Inkwell Notes", monogram: "IN", plan: "Pro, monthly", price: 4.99, day: 24 },
  { id: "wm", name: "Waveform Music", monogram: "WM", plan: "Duo", price: 10.99, day: 29 },
]

const YEARLY = [58.45, 58.45, 61.44, 61.44, 61.44, 66.43, 72.45, 72.45, 72.45, 72.45, 72.45, 72.45]
const LETTERS = ["J", "F", "M", "A", "M", "J", "J", "A", "S", "O", "N", "D"]

export function SubscriptionManager({
  title = "Subscriptions",
  currency = "$",
  month = "December",
  monthShort = "Dec",
  days = 31,
  today = 8,
  subscriptions = SUBSCRIPTIONS,
  yearly = YEARLY,
  onCancel,
  onAdd,
  onOpen,
}: SubscriptionManagerProps) {
  const money = (n: number) => `${currency}${n.toFixed(2)}`
  const active = subscriptions.filter((s) => !s.cancelled)
  const total = active.reduce((sum, s) => sum + s.price, 0)
  const [whole, cents] = total.toFixed(2).split(".")
  const upcoming = [...active].sort((a, b) => a.day - b.day).find((s) => s.day >= today)
  const yearTotal = yearly.reduce((a, b) => a + b, 0)
  const peak = Math.max(1, ...yearly)
  const at = (day: number) => `${((day - 1) / Math.max(1, days - 1)) * 100}%`

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-5 pt-1">
        <Text accessibilityRole="header" className="flex-1 text-[17px] font-semibold text-foreground">{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Add a subscription" onPress={onAdd} className="size-11 items-center justify-center rounded-full border border-border active:bg-muted">
          <Icon name="plus" className="size-5 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-2">
        <Text className="text-[13px] font-semibold uppercase tracking-[1px] text-muted-foreground">Each month</Text>
        <View accessibilityLabel={`${money(total)} each month`} className="mt-1 flex-row items-start">
          <Text className="text-[72px] font-bold leading-[76px] tracking-tighter text-foreground">{currency}{whole}</Text>
          <Text className="mt-2.5 text-[28px] font-bold leading-8 tracking-tight text-muted-foreground">.{cents}</Text>
        </View>
        <View className="mt-2 flex-row flex-wrap items-center gap-2">
          {upcoming ? (
            <View className="flex-row items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5">
              <Icon name="calendar" className="size-4 text-secondary-foreground" />
              <Text className="text-[13px] font-semibold text-secondary-foreground">Next: {upcoming.name}, {upcoming.day} {monthShort}, {money(upcoming.price)}</Text>
            </View>
          ) : null}
          <Text className="text-[13px] text-muted-foreground">{active.length} active</Text>
        </View>

        {/* This month's renewals on a line from the 1st to the last day. */}
        <View accessibilityRole="image" accessibilityLabel={`Renewals in ${month}: ${active.map((s) => `${s.name} on the ${s.day}`).join(", ")}`} className="mt-6 rounded-3xl border border-border bg-card px-4 pb-3 pt-4">
          <View className="flex-row items-baseline justify-between">
            <Text className="text-[15px] font-semibold text-card-foreground">{month}</Text>
            <Text className="text-xs text-muted-foreground">Today, {today} {monthShort}</Text>
          </View>
          <View className="mx-3.5 mt-4 h-[88px]">
            <View className="absolute bottom-[22px] left-0 right-0 h-1 rounded-full bg-border" />
            <View className="absolute bottom-[22px] left-0 h-1 rounded-full bg-foreground" style={{ width: at(today) }} />
            <View className="absolute bottom-[14px] w-0.5 rounded-full bg-foreground" style={{ left: at(today), height: 74, marginLeft: -1 }} />
            {active.map((s, i) => {
              const past = s.day < today
              const high = i % 2 === 1
              return (
                <View key={s.id} className="absolute items-center" style={{ left: at(s.day), marginLeft: -16, bottom: 21 }}>
                  <View className={past ? "size-8 items-center justify-center rounded-full border border-border bg-muted opacity-60" : s.id === upcoming?.id ? "size-8 items-center justify-center rounded-full bg-primary" : "size-8 items-center justify-center rounded-full border border-border bg-background"}>
                    <Text className={s.id === upcoming?.id ? "text-[10px] font-bold text-primary-foreground" : "text-[10px] font-bold text-foreground"}>{s.monogram}</Text>
                  </View>
                  <View className={past ? "w-px bg-foreground" : "w-px bg-border"} style={{ height: high ? 22 : 6 }} />
                  <View className={past ? "size-1.5 rounded-full bg-foreground" : "size-1.5 rounded-full border border-foreground bg-background"} />
                </View>
              )
            })}
            {[1, 8, 15, 22, days].map((d) => (
              <Text key={d} className="absolute bottom-0 w-8 text-center text-[11px] font-medium text-muted-foreground" style={{ left: at(d), marginLeft: -16 }}>{d}</Text>
            ))}
          </View>
        </View>

        <View className="mt-7 flex-row items-baseline justify-between">
          <Text accessibilityRole="header" className="text-lg font-bold text-foreground">All subscriptions</Text>
          <Text className="text-[13px] text-muted-foreground">By renewal</Text>
        </View>
        <View className="mt-2 rounded-3xl border border-border bg-card">
          {subscriptions.map((s, i) => (
            <View key={s.id} className={i ? "border-t border-border" : ""}>
              <Pressable accessibilityRole="button" accessibilityLabel={`${s.name}, ${s.plan}, ${money(s.price)} a month, ${s.cancelled ? "cancelled" : `renews ${s.day} ${monthShort}`}`} onPress={() => onOpen?.(s.id)} className="min-h-[68px] flex-row items-center gap-3 px-4 py-3 active:bg-muted">
                <View className={s.cancelled ? "size-12 items-center justify-center rounded-[14px] border border-border bg-background opacity-60" : "size-12 items-center justify-center rounded-[14px] border border-border bg-background"}>
                  <Text className="text-[15px] font-bold tracking-tight text-foreground">{s.monogram}</Text>
                </View>
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-base font-semibold text-card-foreground">{s.name}</Text>
                  <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{s.plan}</Text>
                </View>
                <View className="items-end">
                  <Text className={s.cancelled ? "text-base font-bold text-muted-foreground line-through" : "text-base font-bold text-card-foreground"}>{money(s.price)}</Text>
                  <Text className="text-xs text-muted-foreground">{s.cancelled ? `Ends ${s.day} ${monthShort}` : `${s.day} ${monthShort}`}</Text>
                </View>
              </Pressable>
              {s.flag && !s.cancelled ? (
                <View className="-mt-1 mb-3 ml-4 mr-4 flex-row items-center gap-2.5 rounded-2xl border border-border bg-background py-1.5 pl-3 pr-1.5">
                  <View className="size-8 items-center justify-center rounded-full bg-muted"><Icon name={s.flag.kind === "price" ? "arrow-up-right" : "clock"} strokeWidth={2} className="size-4 text-foreground" /></View>
                  <View className="flex-1 py-1">
                    <Text className="text-[13px] font-bold text-foreground">{s.flag.kind === "price" ? "Price going up" : "Unused for 30 days"}</Text>
                    <Text className="text-xs text-muted-foreground">{s.flag.text}</Text>
                  </View>
                  {s.flag.kind === "unused" ? (
                    <Pressable accessibilityRole="button" accessibilityLabel={`Cancel ${s.name}`} onPress={() => onCancel?.(s.id)} className="h-11 justify-center rounded-full bg-foreground px-4 active:opacity-80">
                      <Text className="text-[13px] font-semibold text-background">Cancel</Text>
                    </Pressable>
                  ) : null}
                </View>
              ) : null}
            </View>
          ))}
        </View>

        <View className="mt-4 rounded-3xl border border-border bg-card p-5">
          <View className="flex-row items-end justify-between">
            <View>
              <Text className="text-[13px] font-semibold uppercase tracking-[1px] text-muted-foreground">This year</Text>
              <Text className="mt-0.5 text-[34px] font-bold leading-10 tracking-tight text-foreground">{currency}{Math.round(yearTotal).toLocaleString("en-US")}</Text>
            </View>
            <Text className="pb-1.5 text-[13px] text-muted-foreground">{money(yearTotal / Math.max(1, yearly.length))} a month on average</Text>
          </View>
          <View accessibilityRole="image" accessibilityLabel={`Spent each month this year, ${currency}${Math.round(yearTotal)} in all`} className="mt-4 h-24 flex-row items-end gap-1.5">
            {yearly.map((v, i) => (
              <View key={i} className={i === yearly.length - 1 ? "flex-1 rounded-lg bg-primary" : "flex-1 rounded-lg bg-foreground opacity-80"} style={{ height: `${Math.max(8, (v / peak) * 100)}%` }} />
            ))}
          </View>
          <View className="mt-2 flex-row gap-1.5">
            {yearly.map((_, i) => (
              <Text key={i} className={i === yearly.length - 1 ? "flex-1 text-center text-[11px] font-bold text-foreground" : "flex-1 text-center text-[11px] font-medium text-muted-foreground"}>{LETTERS[(12 - yearly.length + i) % 12]}</Text>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
