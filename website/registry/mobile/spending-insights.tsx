// designlang mobile: Spending insights.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the category ring and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg, type IconName } from "./lib/icons"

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

const CATEGORIES: SpendCategory[] = [
  { id: "groceries", name: "Groceries", icon: "bag", amount: 642.18, last: 588.4, count: 23 },
  { id: "dining", name: "Eating out", icon: "flame", amount: 486.5, last: 541.2, count: 17 },
  { id: "home", name: "Home and bills", icon: "home", amount: 912.0, last: 905.0, count: 6 },
  { id: "transport", name: "Transport", icon: "truck", amount: 238.75, last: 196.3, count: 31 },
  { id: "shopping", name: "Shopping", icon: "tag", amount: 371.2, last: 452.9, count: 9 },
  { id: "subs", name: "Subscriptions", icon: "music", amount: 84.97, last: 84.97, count: 5 },
]

const SHADES = [
  { stroke: "stroke-foreground", dot: "bg-foreground", opacity: 1 },
  { stroke: "stroke-muted-foreground", dot: "bg-muted-foreground", opacity: 1 },
  { stroke: "stroke-foreground", dot: "bg-foreground opacity-60", opacity: 0.6 },
  { stroke: "stroke-muted-foreground", dot: "bg-muted-foreground opacity-60", opacity: 0.6 },
  { stroke: "stroke-foreground", dot: "bg-foreground opacity-30", opacity: 0.3 },
  { stroke: "stroke-muted-foreground", dot: "bg-muted-foreground opacity-30", opacity: 0.3 },
]

const money = (n: number, c: string, cents = true) => `${n < 0 ? "-" : ""}${c}${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 })}`

// One piece of the ring, from one share of the way round to another.
function piece(from: number, to: number, r = 78) {
  const gap = 0.012
  const a0 = (from + gap / 2) * Math.PI * 2
  const a1 = Math.max(to - gap / 2, from + gap) * Math.PI * 2
  const x = (a: number) => (100 + r * Math.sin(a)).toFixed(2)
  const y = (a: number) => (100 - r * Math.cos(a)).toFixed(2)
  return `M${x(a0)} ${y(a0)}A${r} ${r} 0 ${a1 - a0 > Math.PI ? 1 : 0} 1 ${x(a1)} ${y(a1)}`
}

export function SpendingInsights({
  month = "November 2026",
  onPrevMonth,
  onNextMonth,
  hasNext = false,
  budget = 3400,
  through = 0.7,
  daysLeft = "9 days left",
  categories = CATEGORIES,
  selected = "groceries",
  onSelect,
  currency = "$",
  onBack,
  onMore,
}: SpendingInsightsProps) {
  const total = categories.reduce((s, c) => s + c.amount, 0)
  const lastTotal = categories.reduce((s, c) => s + c.last, 0)
  const used = budget ? total / budget : 0
  const left = budget - total
  const change = lastTotal ? (total - lastTotal) / lastTotal : 0
  const sorted = [...categories].sort((a, b) => b.amount - a.amount)
  const top = sorted[0]?.amount || 1
  const pick = categories.find((c) => c.id === selected) ?? sorted[0]
  const [whole, cents] = total.toFixed(2).split(".")
  let run = 0
  const parts = sorted.map((c, i) => {
    const from = run / (total || 1)
    run += c.amount
    return { c, from, to: run / (total || 1), shade: SHADES[i % SHADES.length] }
  })

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <Text accessibilityRole="header" className="flex-1 text-center text-[17px] font-semibold text-foreground">Spending</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="More options" onPress={onMore} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="more" strokeWidth={2.5} className="size-6 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-8">
        <View className="mt-1 flex-row items-center rounded-full border border-border p-1">
          <Pressable accessibilityRole="button" accessibilityLabel="Previous month" onPress={onPrevMonth} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="chevron-left" className="size-5 text-foreground" />
          </Pressable>
          <Text className="flex-1 text-center text-[15px] font-semibold text-foreground">{month}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Next month" accessibilityState={{ disabled: !hasNext }} disabled={!hasNext} onPress={onNextMonth} className="size-11 items-center justify-center rounded-full active:bg-muted disabled:opacity-60">
            <Icon name="chevron-right" className={hasNext ? "size-5 text-foreground" : "size-5 text-muted-foreground"} />
          </Pressable>
        </View>

        <Text className="mt-6 text-[13px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">Spent this month</Text>
        <Text accessibilityLabel={`Spent ${money(total, currency)} of a ${money(budget, currency, false)} budget`} className="mt-1 text-[60px] font-bold leading-[64px] tracking-tighter text-foreground">
          <Text className="text-[32px] font-semibold text-muted-foreground">{currency}</Text>
          {Number(whole).toLocaleString("en-US")}
          <Text className="text-[32px] font-semibold text-muted-foreground">.{cents}</Text>
        </Text>
        <View className="mt-1 flex-row items-center gap-2">
          <View className="flex-row items-center gap-1 rounded-full bg-secondary px-2.5 py-1">
            <Icon name={change > 0 ? "arrow-up-right" : "arrow-down-left"} strokeWidth={2.25} className="size-3.5 text-secondary-foreground" />
            <Text className="text-xs font-semibold text-secondary-foreground">{`${Math.abs(change * 100).toFixed(1)}%`}</Text>
          </View>
          <Text className="text-[13px] text-muted-foreground">{`against ${money(lastTotal, currency, false)} last month`}</Text>
        </View>

        <View className="mt-5">
          <View className="h-2.5 overflow-hidden rounded-full bg-muted">
            <View className="h-full rounded-full bg-foreground" style={{ width: `${Math.min(used, 1) * 100}%` }} />
          </View>
          {through < 1 ? <View className="absolute -top-1 -ml-px h-[18px] w-0.5 rounded-full bg-primary" style={{ left: `${Math.max(through, 0) * 100}%` }} /> : null}
          <View className="mt-2.5 flex-row justify-between">
            <Text className="text-[13px] font-medium text-foreground">{left >= 0 ? `${money(left, currency)} left of ${money(budget, currency, false)}` : `${money(-left, currency)} over budget`}</Text>
            <Text className="text-[13px] text-muted-foreground">{daysLeft}</Text>
          </View>
        </View>

        <View className="mt-6 rounded-3xl border border-border bg-card p-5">
          <View className="flex-row items-baseline justify-between">
            <Text accessibilityRole="header" className="text-[17px] font-bold text-card-foreground">By category</Text>
            <Text className="text-[13px] text-muted-foreground">{`${categories.length} categories`}</Text>
          </View>
          <View accessibilityRole="image" accessibilityLabel={`Share by category: ${parts.map((p) => `${p.c.name} ${Math.round((p.to - p.from) * 100)}%`).join(", ")}`} className="mt-3 h-[200px] items-center justify-center">
            <Svg viewBox="0 0 200 200" fill="none" className="absolute size-[200px]">
              <Circle cx={100} cy={100} r={78} strokeWidth={20} className="stroke-muted" />
              {parts.map((p) => (
                <Path key={p.c.id} d={piece(p.from, p.to)} strokeWidth={p.c.id === pick?.id ? 30 : 20} className={p.c.id === pick?.id ? "stroke-primary" : p.shade.stroke} opacity={p.c.id === pick?.id ? 1 : p.shade.opacity} />
              ))}
            </Svg>
            <Text numberOfLines={1} className="max-w-[110px] text-[13px] font-medium text-muted-foreground">{pick?.name}</Text>
            <Text className="text-[40px] font-bold leading-[44px] tracking-tighter text-card-foreground">
              {Math.round(((pick?.amount ?? 0) / (total || 1)) * 100)}
              <Text className="text-xl font-semibold text-muted-foreground">%</Text>
            </Text>
            <Text className="text-[13px] font-semibold text-card-foreground">{money(pick?.amount ?? 0, currency, false)}</Text>
          </View>
        </View>

        <View accessibilityRole="radiogroup" className="mt-3 overflow-hidden rounded-3xl border border-border">
          {parts.map(({ c, shade }, i) => {
            const on = c.id === pick?.id
            const diff = c.last ? (c.amount - c.last) / c.last : 0
            const flat = Math.abs(diff) < 0.005
            return (
              <Pressable key={c.id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${c.name}, ${money(c.amount, currency)}, ${c.count} payments, ${flat ? "same as" : `${Math.abs(Math.round(diff * 100))}% ${diff > 0 ? "more than" : "less than"}`} last month`} onPress={() => onSelect?.(c.id)} className={`${i ? "border-t border-border " : ""}active:bg-muted min-h-[72px] flex-row items-center gap-3 px-4 py-3`}>
                <View className={on ? "size-11 items-center justify-center rounded-2xl bg-primary" : "size-11 items-center justify-center rounded-2xl bg-muted"}>
                  <Icon name={c.icon} className={on ? "size-5 text-primary-foreground" : "size-5 text-foreground"} />
                </View>
                <View className="flex-1">
                  <View className="flex-row items-baseline justify-between gap-2">
                    <Text numberOfLines={1} className="flex-1 text-[15px] font-semibold text-foreground">{c.name}</Text>
                    <Text className="text-[15px] font-bold text-foreground">{money(c.amount, currency)}</Text>
                  </View>
                  <View className="mt-2 flex-row items-center gap-3">
                    <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                      <View className={on ? "h-full rounded-full bg-primary" : `h-full rounded-full ${shade.dot}`} style={{ width: `${(c.amount / top) * 100}%` }} />
                    </View>
                    <View className="w-[64px] flex-row items-center justify-end gap-0.5">
                      {flat ? null : <Icon name={diff > 0 ? "arrow-up-right" : "arrow-down-left"} strokeWidth={2.25} className="size-3 text-muted-foreground" />}
                      <Text className="text-xs font-medium text-muted-foreground">{flat ? "Same" : `${Math.abs(Math.round(diff * 100))}%`}</Text>
                    </View>
                  </View>
                </View>
              </Pressable>
            )
          })}
        </View>
      </ScrollView>
    </View>
  )
}
