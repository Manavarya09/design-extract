// designlang mobile: Money home.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the balance chart and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, Path, Svg, type IconName } from "./lib/icons"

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

const RANGES: MoneyRange[] = [
  { id: "1w", label: "1W", note: "this week", points: [8310, 8290, 8344, 8302, 8365, 8398, 8420] },
  { id: "1m", label: "1M", note: "this month", points: [8108, 8070, 7990, 8040, 8150, 8120, 8060, 8190, 8270, 8240, 8330, 8420] },
  { id: "3m", label: "3M", note: "in 3 months", points: [7420, 7610, 7480, 7700, 7650, 7900, 7820, 8010, 7940, 8160, 8090, 8250, 8420] },
  { id: "1y", label: "1Y", note: "this year", points: [5200, 5480, 5390, 5920, 6110, 5980, 6450, 6720, 6610, 7180, 7560, 7890, 8420] },
]

const CATEGORIES: MoneyCategory[] = [
  { id: "home", label: "Home", amount: 1240 },
  { id: "food", label: "Food", amount: 612 },
  { id: "travel", label: "Travel", amount: 284 },
  { id: "other", label: "Other", amount: 198 },
]

const ACTIVITY: MoneyActivity[] = [
  { id: "1", title: "Fernhill Market", detail: "Groceries, 9:12", amount: "-$42.10", icon: "bag" },
  { id: "2", title: "Dara Whitlock", detail: "Rent share, yesterday", amount: "+$640.00", incoming: true, icon: "user" },
  { id: "3", title: "Northline Rail", detail: "Travel, yesterday", amount: "-$18.50", icon: "truck" },
]

const TABS: MoneyTab[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "cards", label: "Cards", icon: "card" },
  { id: "insights", label: "Insights", icon: "chart" },
  { id: "profile", label: "Profile", icon: "user" },
]

// The bar's segments and the legend's dots, largest share first.
const SHADES = [
  { bar: "bg-primary", dot: "bg-primary" },
  { bar: "bg-foreground", dot: "bg-foreground" },
  { bar: "bg-muted-foreground", dot: "bg-muted-foreground" },
  { bar: "bg-border", dot: "bg-border" },
]

const W = 320
const H = 132

// A smooth line through the points (Catmull-Rom as cubic curves), on a W by H drawing.
function line(points: number[]) {
  const lo = Math.min(...points)
  const hi = Math.max(...points)
  const span = hi - lo || 1
  const xy = points.map((v, i) => [(i / Math.max(1, points.length - 1)) * (W - 18), 12 + (1 - (v - lo) / span) * (H - 28)])
  let d = `M${xy[0][0]} ${xy[0][1].toFixed(1)}`
  for (let i = 0; i < xy.length - 1; i++) {
    const [p0, p1, p2, p3] = [xy[i - 1] ?? xy[i], xy[i], xy[i + 1], xy[i + 2] ?? xy[i + 1]]
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`
  }
  return { d, area: `${d}L${xy[xy.length - 1][0]} ${H}L0 ${H}Z`, end: xy[xy.length - 1] }
}

const whole = (n: number) => Math.round(n).toLocaleString("en-US")

export function MoneyHome({
  name = "Maya Okafor",
  initials = "MO",
  balance = "$8,420.55",
  hidden = false,
  onHiddenChange,
  ranges = RANGES,
  range = "1m",
  onRangeChange,
  currency = "$",
  spendingTitle = "Spent in December",
  categories = CATEGORIES,
  budget = 2800,
  activity = ACTIVITY,
  onActivityPress,
  onSend,
  onRequest,
  onTopUp,
  onSeeAll,
  onProfile,
  tabs = TABS,
  tab = "home",
  onTabChange,
}: MoneyHomeProps) {
  const current = ranges.find((r) => r.id === range) ?? ranges[0]
  const chart = current ? line(current.points) : null
  const change = current ? current.points[current.points.length - 1] - current.points[0] : 0
  const [units, cents] = balance.split(".")
  const parts = [...categories].sort((a, b) => b.amount - a.amount).slice(0, SHADES.length)
  const spent = parts.reduce((sum, c) => sum + c.amount, 0)
  const first = name.split(/\s+/)[0]

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-5 pb-2 pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={onProfile} className="size-11 items-center justify-center rounded-full bg-foreground active:opacity-70">
          <Text className="text-sm font-bold text-background">{initials}</Text>
        </Pressable>
        <View className="flex-1">
          <Text className="text-[13px] leading-[18px] text-muted-foreground">Good morning</Text>
          <Text numberOfLines={1} className="text-base font-semibold leading-[22px] text-foreground">{first}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={hidden ? "Show balance" : "Hide balance"} onPress={() => onHiddenChange?.(!hidden)} className="size-11 items-center justify-center rounded-full border border-border active:bg-muted">
          <Icon name={hidden ? "eye-off" : "eye"} className="size-5 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="px-5 pt-4">
          <Text className="text-[11px] font-semibold uppercase leading-4 tracking-[1.5px] text-muted-foreground">Total balance</Text>
          <Text accessibilityLiveRegion="polite" accessibilityLabel={hidden ? "Balance hidden" : `Balance ${balance}`} numberOfLines={1} className="mt-1 text-[54px] font-bold leading-[60px] tracking-tighter text-foreground">
            {hidden ? "••••••" : units}
            {hidden || !cents ? null : <Text className="text-[28px] font-semibold tracking-tight text-muted-foreground">.{cents}</Text>}
          </Text>
          <View className="mt-2 flex-row items-center gap-2">
            <View className="flex-row items-center gap-1 rounded-full bg-foreground px-2.5 py-1">
              <Icon name={change >= 0 ? "arrow-up-right" : "arrow-down-left"} strokeWidth={2.5} className="size-3.5 text-background" />
              <Text className="text-[13px] font-bold text-background">{change >= 0 ? "+" : "-"}{currency}{whole(Math.abs(change))}</Text>
            </View>
            <Text className="text-[13px] text-muted-foreground">{current?.note}</Text>
          </View>
        </View>

        {chart ? (
          <View className="mt-4 h-[132px]" accessibilityRole="image" accessibilityLabel={`Balance ${current?.note}, from ${currency}${whole(current!.points[0])} to ${currency}${whole(current!.points[current!.points.length - 1])}`}>
            <Svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="h-[132px] w-full">
              <Path d={chart.area} className="fill-primary" opacity={0.12} />
              <Path d={chart.d} fill="none" strokeWidth={2.5} strokeLinecap="round" vectorEffect="non-scaling-stroke" className="stroke-primary" />
            </Svg>
            <View className="absolute bottom-0 w-px bg-border" style={{ left: `${(chart.end[0] / W) * 100 - 0.5}%`, top: `${(chart.end[1] / H) * 100}%` }} />
            <View className="absolute size-4 items-center justify-center rounded-full bg-primary" style={{ left: `${(chart.end[0] / W) * 100}%`, top: `${(chart.end[1] / H) * 100}%`, marginLeft: -14, marginTop: -8 }}>
              <View className="size-1.5 rounded-full bg-background" />
            </View>
          </View>
        ) : null}
        <View className="flex-row justify-between px-5 pt-2">
          <Text className="text-xs font-medium text-muted-foreground">{current ? `${currency}${whole(Math.min(...current.points))} low` : ""}</Text>
          <Text className="text-xs font-medium text-muted-foreground">{current ? `${currency}${whole(Math.max(...current.points))} high` : ""}</Text>
        </View>

        <View accessibilityRole="tablist" className="mx-5 mt-3 flex-row rounded-full bg-muted p-1">
          {ranges.map((r) => {
            const on = r.id === current?.id
            return (
              <Pressable key={r.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`Show ${r.note}`} onPress={() => onRangeChange?.(r.id)} className={on ? "h-11 flex-1 items-center justify-center rounded-full bg-foreground" : "h-11 flex-1 items-center justify-center rounded-full active:opacity-70"}>
                <Text className={on ? "text-[13px] font-bold text-background" : "text-[13px] font-semibold text-foreground"}>{r.label}</Text>
              </Pressable>
            )
          })}
        </View>

        <View className="mt-5 flex-row gap-2 px-5">
          {[
            { label: "Send", icon: "arrow-up-right" as const, on: onSend, main: true },
            { label: "Request", icon: "arrow-down-left" as const, on: onRequest },
            { label: "Top up", icon: "plus" as const, on: onTopUp },
          ].map((a) => (
            <Pressable key={a.label} accessibilityRole="button" onPress={a.on} className={a.main ? "h-12 flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-primary active:opacity-80" : "h-12 flex-1 flex-row items-center justify-center gap-1.5 rounded-full border border-border bg-card active:bg-muted"}>
              <Icon name={a.icon} strokeWidth={2.25} className={a.main ? "size-[18px] text-primary-foreground" : "size-[18px] text-foreground"} />
              <Text className={a.main ? "text-sm font-semibold text-primary-foreground" : "text-sm font-semibold text-card-foreground"}>{a.label}</Text>
            </Pressable>
          ))}
        </View>

        <View className="mx-5 mt-6 rounded-3xl border border-border bg-card p-5">
          <View className="flex-row items-end justify-between">
            <View>
              <Text accessibilityRole="header" className="text-[13px] font-medium leading-[18px] text-muted-foreground">{spendingTitle}</Text>
              <Text className="mt-0.5 text-[28px] font-bold leading-8 tracking-tight text-card-foreground">{currency}{whole(spent)}</Text>
            </View>
            <Text className="pb-1 text-[13px] font-medium text-muted-foreground">of {currency}{whole(budget)}</Text>
          </View>
          <View className="mt-4 h-3 flex-row gap-1 overflow-hidden rounded-full" accessibilityRole="image" accessibilityLabel={parts.map((c) => `${c.label} ${currency}${whole(c.amount)}`).join(", ")}>
            {parts.map((c, i) => (
              <View key={c.id} className={`h-3 rounded-full ${SHADES[i].bar}`} style={{ flex: c.amount }} />
            ))}
            {budget > spent ? <View className="h-3 rounded-full border border-dashed border-muted-foreground" style={{ flex: budget - spent }} /> : null}
          </View>
          <View className="mt-4 flex-row flex-wrap gap-y-3">
            {parts.map((c, i) => (
              <View key={c.id} className="w-1/2 flex-row items-center gap-2 pr-5">
                <View className={`size-2.5 rounded-full ${SHADES[i].dot}`} />
                <Text numberOfLines={1} className="flex-1 text-[13px] text-muted-foreground">{c.label}</Text>
                <Text className="text-[13px] font-semibold text-card-foreground">{currency}{whole(c.amount)}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="mt-6 flex-row items-center justify-between px-5">
          <Text accessibilityRole="header" className="text-lg font-bold text-foreground">Recent</Text>
          <Pressable accessibilityRole="link" onPress={onSeeAll} className="min-h-11 justify-center active:opacity-70">
            <Text className="text-sm font-semibold text-foreground underline">See all</Text>
          </Pressable>
        </View>
        <View className="px-5">
          {activity.map((a) => (
            <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={`${a.title}, ${a.detail}, ${a.incoming ? "received" : "paid"} ${a.amount.replace(/^[+-]/, "")}`} onPress={() => onActivityPress?.(a.id)} className="min-h-16 flex-row items-center gap-3 py-2 active:opacity-70">
              <View className="size-11 items-center justify-center rounded-2xl bg-muted">
                <Icon name={a.icon ?? "wallet"} className="size-5 text-foreground" />
              </View>
              <View className="flex-1">
                <Text numberOfLines={1} className="text-[15px] font-semibold leading-5 text-foreground">{a.title}</Text>
                <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">{a.detail}</Text>
              </View>
              <Text className={a.incoming ? "text-[15px] font-bold text-foreground" : "text-[15px] font-medium text-muted-foreground"}>{a.amount}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>

      <View accessibilityRole="tablist" className="flex-row border-t border-border bg-background px-2 pt-1">
        {tabs.map((item) => {
          const on = item.id === tab
          return (
            <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onTabChange?.(item.id)} className="min-h-14 flex-1 items-center justify-center gap-1 active:opacity-70">
              <Icon name={item.icon} strokeWidth={on ? 2.25 : 1.75} className={on ? "size-6 text-foreground" : "size-6 text-muted-foreground"} />
              <Text className={on ? "text-[11px] font-semibold text-foreground" : "text-[11px] font-medium text-muted-foreground"}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
