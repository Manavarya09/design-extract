// designlang mobile: Stock portfolio.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the chart, the sparklines and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"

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

// A smooth, believable walk that ends on `end`, the same every time for a seed.
function walk(seed: number, n: number, end: number, swing: number, drift: number) {
  let s = seed
  const rand = () => ((s = (s * 1103515245 + 12345) >>> 0) >>> 8) / 16777216 - 0.5
  const steps = Array.from({ length: n }, (_, i) => rand() * swing + Math.sin(i / 3 + seed) * swing * 0.35 + drift)
  const out: number[] = []
  let v = end
  for (let i = n - 1; i >= 0; i--) {
    out[i] = Math.round(v * 100) / 100
    v -= steps[i]
  }
  return out
}

const hourLabel = (minutes: number) => {
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`
}

const DAYS = ["Mon 30 Nov", "Tue 1 Dec", "Wed 2 Dec", "Thu 3 Dec", "Fri 4 Dec", "Mon 7 Dec", "Tue 8 Dec"]
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const RANGES: PortfolioRange[] = [
  { id: "1d", label: "1D", name: "Today", values: walk(11, 27, 84213.57, 260, 46), times: Array.from({ length: 27 }, (_, i) => hourLabel(570 + i * 15)) },
  { id: "1w", label: "1W", name: "Past week", values: walk(5, 28, 84213.57, 520, 92), times: Array.from({ length: 28 }, (_, i) => DAYS[Math.min(6, Math.floor(i / 4))]) },
  { id: "1m", label: "1M", name: "Past month", values: walk(23, 30, 84213.57, 900, -40), times: Array.from({ length: 30 }, (_, i) => `${((i + 8) % 30) + 1} ${i < 22 ? "Nov" : "Dec"}`) },
  { id: "1y", label: "1Y", name: "Past year", values: walk(41, 36, 84213.57, 2100, 380), times: Array.from({ length: 36 }, (_, i) => `${MONTHS[Math.floor(i / 3)]} 2026`) },
  { id: "all", label: "ALL", name: "Since you started", values: walk(7, 40, 84213.57, 2600, 1350), times: Array.from({ length: 40 }, (_, i) => `${MONTHS[(i * 3 + 2) % 12]} ${2017 + Math.floor((i * 3 + 2) / 12)}`) },
]

const HOLDINGS: Holding[] = [
  { id: "nrdl", ticker: "NRDL", name: "Nordale Energy", shares: 42, value: 18406.92, change: 0.0231, trend: [40, 42, 41, 44, 43, 46, 48, 47, 50] },
  { id: "hlx", ticker: "HLX", name: "Helix Robotics", shares: 18, value: 14212.8, change: 0.0418, trend: [30, 29, 33, 32, 35, 38, 37, 41, 44] },
  { id: "crv", ticker: "CRV", name: "Corvane Health", shares: 60, value: 9731.4, change: -0.0126, trend: [52, 50, 51, 48, 49, 47, 46, 47, 45] },
  { id: "lmn", ticker: "LMN", name: "Lumen Freight", shares: 125, value: 7488.75, change: 0.0062, trend: [20, 21, 20, 22, 21, 22, 23, 22, 23] },
  { id: "osk", ticker: "OSK", name: "Oskar Payments", shares: 30, value: 6120.3, change: -0.0207, trend: [64, 66, 63, 61, 62, 58, 59, 56, 55] },
]

const money = (n: number) => `$${Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
const pct = (n: number) => `${n < 0 ? "-" : "+"}${(Math.abs(n) * 100).toFixed(2)}%`

// A line through the points, as smooth curves.
function smooth(pts: [number, number][]) {
  const f = (n: number) => n.toFixed(1)
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`
  }
  return d
}

const W = 340
const H = 168
const TOP = 34
const BOTTOM = 8

function points(values: number[]) {
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const span = hi - lo || 1
  return values.map((v, i) => [(i / Math.max(1, values.length - 1)) * W, TOP + (1 - (v - lo) / span) * (H - TOP - BOTTOM)] as [number, number])
}

function Sparkline({ trend, up }: { trend: number[]; up: boolean }) {
  const lo = Math.min(...trend)
  const span = Math.max(...trend) - lo || 1
  const pts = trend.map((v, i) => [(i / Math.max(1, trend.length - 1)) * 60, 3 + (1 - (v - lo) / span) * 22] as [number, number])
  return (
    <Svg viewBox="0 0 60 28" preserveAspectRatio="none" fill="none" className="h-7 w-11" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={smooth(pts)} fill="none" strokeWidth={2} strokeLinecap="round" className={up ? "stroke-primary" : "stroke-muted-foreground"} />
    </Svg>
  )
}

export function StockPortfolio({
  title = "Portfolio",
  value = 84213.57,
  ranges = RANGES,
  range = "1d",
  onRangeChange,
  scrub,
  onScrub,
  holdings = HOLDINGS,
  onPickHolding,
  cash = 2480.0,
  initials = "AV",
  onProfile,
  onSearch,
  onBuy,
  onSell,
}: StockPortfolioProps) {
  const shown = ranges.find((r) => r.id === range) ?? ranges[0]
  const values = shown?.values.length ? shown.values : [value, value]
  const first = values[0]
  const change = value - first
  const share = first ? change / first : 0
  const up = change >= 0
  const pts = points(values)
  const last = values.length - 1
  const at = Math.min(Math.max(scrub ?? last, 0), last)
  const marker = pts[at]
  const left = (marker[0] / W) * 100
  const lo = Math.min(...values)
  const hi = Math.max(...values)
  const columns = 7

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 pb-1 pt-1">
        <Text accessibilityRole="header" className="text-[17px] font-semibold text-foreground">{title}</Text>
        <View className="flex-row items-center gap-1">
          <Pressable accessibilityRole="button" accessibilityLabel="Search stocks" onPress={onSearch} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="search" className="size-[22px] text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={onProfile} className="size-11 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Text className="text-[13px] font-bold text-foreground">{initials}</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="px-5 pt-3">
          <Text className="text-[13px] font-medium text-muted-foreground">Total value</Text>
          <Text numberOfLines={1} className="mt-1 text-[46px] font-bold leading-[52px] tracking-tighter text-foreground">
            ${Math.floor(value).toLocaleString("en-US")}
            <Text className="text-[28px] font-bold tracking-tight text-muted-foreground">.{String(Math.round((value % 1) * 100)).padStart(2, "0")}</Text>
          </Text>
          <View className="mt-3 flex-row items-center gap-2">
            <View className={up ? "flex-row items-center gap-1 rounded-full bg-primary px-2.5 py-1" : "flex-row items-center gap-1 rounded-full bg-foreground px-2.5 py-1"}>
              <Icon name={up ? "arrow-up-right" : "arrow-down-left"} strokeWidth={2.5} className={up ? "size-3.5 text-primary-foreground" : "size-3.5 text-background"} />
              <Text className={up ? "text-[13px] font-bold text-primary-foreground" : "text-[13px] font-bold text-background"}>{pct(share)}</Text>
            </View>
            <Text className="text-[13px] font-semibold text-foreground">{up ? "+" : "-"}{money(change)}</Text>
            <Text className="text-[13px] text-muted-foreground">{shown?.name}</Text>
          </View>
        </View>

        <View className="mt-5 px-4">
          <View
            accessibilityRole="image"
            accessibilityLabel={`${shown?.name}: from ${money(first)} to ${money(value)}. Low ${money(lo)}, high ${money(hi)}. Marker at ${shown?.times[at] ?? ""}, ${money(values[at])}.`}
            className="h-[168px]"
          >
            <Svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" fill="none" className="h-[168px] w-full">
              {[0.33, 0.66].map((y) => (
                <Path key={y} d={`M0 ${TOP + y * (H - TOP - BOTTOM)}H${W}`} strokeWidth={1} strokeDasharray="2 5" className="stroke-border" />
              ))}
              <Path d={`${smooth(pts)}L${W} ${H}L0 ${H}Z`} opacity={0.12} className="fill-primary" />
              <Path d={`M0 ${H - 0.5}H${W}`} strokeWidth={1} className="stroke-border" />
              <Path d={smooth(pts.slice(0, at + 1))} fill="none" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" className="stroke-primary" />
              {at < last ? <Path d={smooth(pts.slice(at))} fill="none" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="stroke-muted-foreground" opacity={0.6} /> : null}
            </Svg>
            {/* The scrub marker: a hairline down to the point, the dot, and the value above. */}
            <View className="absolute bottom-0 w-px bg-foreground" style={{ left: `${left}%`, top: 30 }} />
            <View className="absolute size-3.5 rounded-full border-[3px] border-background bg-foreground" style={{ left: `${left}%`, top: marker[1] - 7, marginLeft: -7 }} />
            <View className="absolute top-0 w-[150px] items-center rounded-full bg-foreground px-3 py-1" style={{ left: `${Math.min(Math.max(left, 22), 78)}%`, marginLeft: -75 }}>
              <Text numberOfLines={1} className="text-xs font-bold text-background">
                {money(values[at])}
                <Text className="text-xs font-medium text-background">   {shown?.times[at]}</Text>
              </Text>
            </View>
            {/* Pressing a column of the chart moves the marker there. */}
            <View className="absolute inset-x-0 bottom-0 flex-row" style={{ top: 30 }}>
              {Array.from({ length: columns }, (_, c) => {
                const index = Math.round(((c + 0.5) / columns) * last)
                return (
                  <Pressable key={c} accessibilityRole="button" accessibilityLabel={`Show the value at ${shown?.times[index] ?? ""}`} accessibilityState={{ selected: index === at }} onPress={() => onScrub?.(index)} className="min-h-11 flex-1 active:opacity-70" />
                )
              })}
            </View>
          </View>
        </View>

        <View accessibilityRole="tablist" className="mx-5 mt-4 flex-row rounded-full border border-border bg-card p-1">
          {ranges.map((r) => {
            const on = r.id === shown?.id
            return (
              <Pressable key={r.id} accessibilityRole="tab" accessibilityLabel={r.name} accessibilityState={{ selected: on }} onPress={() => onRangeChange?.(r.id)} className={on ? "min-h-11 flex-1 items-center justify-center rounded-full bg-foreground" : "min-h-11 flex-1 items-center justify-center rounded-full active:bg-muted"}>
                <Text className={on ? "text-[13px] font-bold text-background" : "text-[13px] font-semibold text-muted-foreground"}>{r.label}</Text>
              </Pressable>
            )
          })}
        </View>

        <View className="mx-5 mt-5 flex-row rounded-3xl border border-border bg-card">
          <View className="flex-1 px-4 py-3.5">
            <Text className="text-xs font-medium text-muted-foreground">Invested</Text>
            <Text numberOfLines={1} className="mt-0.5 text-[17px] font-bold tracking-tight text-card-foreground">{money(value - cash)}</Text>
          </View>
          <View className="flex-1 border-l border-border px-4 py-3.5">
            <Text className="text-xs font-medium text-muted-foreground">Cash to invest</Text>
            <Text numberOfLines={1} className="mt-0.5 text-[17px] font-bold tracking-tight text-card-foreground">{money(cash)}</Text>
          </View>
        </View>

        <View className="mt-6 flex-row items-baseline justify-between px-5">
          <Text accessibilityRole="header" className="text-xl font-bold tracking-tight text-foreground">Holdings</Text>
          <Text className="text-[13px] font-medium text-muted-foreground">{holdings.length} stocks</Text>
        </View>
        <View className="mt-2 px-3">
          {holdings.map((h, i) => {
            const rise = h.change >= 0
            return (
              <Pressable
                key={h.id}
                accessibilityRole="button"
                accessibilityLabel={`${h.name}, ${h.shares} shares, ${money(h.value)}, ${rise ? "up" : "down"} ${(Math.abs(h.change) * 100).toFixed(2)} percent today`}
                onPress={() => onPickHolding?.(h.id)}
                className="min-h-11 flex-row items-center gap-2.5 rounded-2xl px-2 py-3 active:bg-muted"
              >
                <View className="size-11 items-center justify-center rounded-[14px] border border-border bg-card">
                  <Text className="text-[10px] font-bold tracking-[0.5px] text-card-foreground">{h.ticker}</Text>
                </View>
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-[15px] font-semibold text-foreground">{h.name}</Text>
                  <Text className="text-[13px] text-muted-foreground">{h.shares} shares</Text>
                </View>
                <Sparkline trend={h.trend} up={rise} />
                <View className="w-[80px] items-end">
                  <Text numberOfLines={1} className="text-[15px] font-semibold text-foreground">{money(h.value)}</Text>
                  <Text className={rise ? "text-[13px] font-semibold text-foreground" : "text-[13px] font-medium text-muted-foreground"}>{pct(h.change)}</Text>
                </View>
                {i < holdings.length - 1 ? <View className="absolute bottom-0 left-[62px] right-2 h-px bg-border" /> : null}
              </Pressable>
            )
          })}
        </View>
      </ScrollView>

      <View className="flex-row gap-3 border-t border-border bg-background px-5 pb-3 pt-3">
        <Pressable accessibilityRole="button" onPress={onSell} className="h-14 flex-1 items-center justify-center rounded-full border border-border bg-card active:bg-muted">
          <Text className="text-base font-semibold text-card-foreground">Sell</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onBuy} className="h-14 flex-1 items-center justify-center rounded-full bg-primary active:opacity-80">
          <Text className="text-base font-semibold text-primary-foreground">Buy</Text>
        </Pressable>
      </View>
    </View>
  )
}
