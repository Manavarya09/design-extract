// designlang mobile: Sleep report.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the stage chart, the score ring and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

/** 0 awake, 1 REM, 2 light, 3 deep. */
export type SleepStage = 0 | 1 | 2 | 3

export type SleepNight = {
  id: string
  /** One letter under the bar: "M". */
  short: string
  name: string
  /** Hours on a clock that runs past midnight: 23.5 is 11:30 pm, 30.75 is 6:45 am. */
  bed: number
  wake: number
}

export type SleepReportProps = {
  title?: string
  date?: string
  /** Out of 100. */
  score?: number
  /** A word for the score: "Good". */
  verdict?: string
  /** The stage for each ten minutes of the night, from going to bed. */
  stages?: SleepStage[]
  /** When the night began, on the same clock as SleepNight. */
  start?: number
  week?: SleepNight[]
  /** The id of the night on show. */
  night?: string
  onNightChange?: (id: string) => void
  onBack?: () => void
  onShare?: () => void
}

// A made-up night in ten-minute steps: light sleep into deep early on, longer REM towards morning.
const STAGES: SleepStage[] = [0, 0, 2, 2, 3, 3, 3, 3, 2, 2, 1, 1, 2, 2, 3, 3, 3, 2, 2, 2, 1, 1, 1, 2, 0, 2, 2, 3, 3, 2, 2, 1, 1, 1, 2, 2, 2, 2, 1, 1, 1, 1, 2, 2, 0, 2, 1, 1]

const WEEK: SleepNight[] = [
  { id: "mon", short: "M", name: "Monday", bed: 23.25, wake: 30.5 },
  { id: "tue", short: "T", name: "Tuesday", bed: 23.75, wake: 30.75 },
  { id: "wed", short: "W", name: "Wednesday", bed: 24.5, wake: 30.5 },
  { id: "thu", short: "T", name: "Thursday", bed: 23, wake: 30.25 },
  { id: "fri", short: "F", name: "Friday", bed: 24.75, wake: 32 },
  { id: "sat", short: "S", name: "Saturday", bed: 24.25, wake: 31.5 },
  { id: "sun", short: "S", name: "Sunday", bed: 23, wake: 31 },
]

const NAMES = ["Awake", "REM", "Light", "Deep"]
const FILLS = ["fill-muted-foreground", "fill-primary", "fill-foreground", "fill-foreground"]
const DOTS = ["bg-muted-foreground", "bg-primary", "bg-foreground opacity-60", "bg-foreground"]

const clock = (h: number) => {
  const hour = Math.floor(h) % 24
  const min = Math.round((h % 1) * 60)
  return `${hour % 12 || 12}:${String(min).padStart(2, "0")} ${hour < 12 ? "am" : "pm"}`
}
const span = (minutes: number) => `${Math.floor(minutes / 60)}h ${minutes % 60}m`

function ring(share: number) {
  const part = Math.min(Math.max(share, 0.004), 0.9999)
  const a = part * Math.PI * 2
  return `M40 6A34 34 0 ${part > 0.5 ? 1 : 0} 1 ${(40 + 34 * Math.sin(a)).toFixed(2)} ${(40 - 34 * Math.cos(a)).toFixed(2)}`
}

export function SleepReport({
  title = "Last night",
  date = "Saturday into Sunday",
  score = 86,
  verdict = "Good",
  stages = STAGES,
  start = 23,
  week = WEEK,
  night = "sun",
  onNightChange,
  onBack,
  onShare,
}: SleepReportProps) {
  const W = 300
  const step = W / Math.max(1, stages.length)
  const rowY = [6, 30, 54, 78]
  const asleep = stages.filter((s) => s > 0).length * 10
  const counts = [0, 1, 2, 3].map((k) => stages.filter((s) => s === k).length * 10)
  const end = start + (stages.length * 10) / 60
  // The stepped line joining the blocks.
  const line = stages.map((s, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)} ${rowY[s] + 7}H${((i + 1) * step).toFixed(1)}`).join("")
  const runs: { stage: SleepStage; from: number; to: number }[] = []
  stages.forEach((st, i) => {
    const last = runs[runs.length - 1]
    if (last && last.stage === st) last.to = i + 1
    else runs.push({ stage: st, from: i, to: i + 1 })
  })
  const lo = Math.min(...week.map((n) => n.bed)) - 0.5
  const hi = Math.max(...week.map((n) => n.wake)) + 0.5

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <Text className="flex-1 text-center text-[15px] font-semibold text-foreground">{date}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Share" onPress={onShare} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="share" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6">
        <View className="mt-2 flex-row items-center">
          <View className="flex-1">
            <Text accessibilityRole="header" className="text-[13px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">{title}</Text>
            <Text className="mt-1 text-[56px] font-bold leading-[58px] tracking-tighter text-foreground">
              {Math.floor(asleep / 60)}<Text className="text-[28px] font-semibold text-muted-foreground">h </Text>{asleep % 60}<Text className="text-[28px] font-semibold text-muted-foreground">m</Text>
            </Text>
            <Text className="mt-1 text-[13px] text-muted-foreground">{clock(start)} to {clock(end)}</Text>
          </View>
          <View accessibilityRole="image" accessibilityLabel={`Sleep score ${score} of 100, ${verdict}`} className="size-[92px] items-center justify-center">
            <Svg viewBox="0 0 80 80" fill="none" className="absolute size-[92px]">
              <Circle cx={40} cy={40} r={34} strokeWidth={8} className="stroke-border" />
              <Path d={ring(score / 100)} strokeWidth={8} strokeLinecap="round" className="stroke-primary" />
            </Svg>
            <Text className="text-[26px] font-bold leading-7 tracking-tight text-foreground">{score}</Text>
            <Text className="text-[11px] font-medium text-muted-foreground">{verdict}</Text>
          </View>
        </View>

        <View className="mt-6 rounded-3xl border border-border bg-card p-4">
          <View className="flex-row">
            <View className="w-12" style={{ height: 92 }}>
              {NAMES.map((n, k) => (
                <Text key={n} className="absolute left-0 text-[11px] font-medium leading-4 text-muted-foreground" style={{ top: rowY[k] - 1 }}>{n}</Text>
              ))}
            </View>
            <View className="flex-1" accessibilityRole="image" accessibilityLabel={`Stages through the night: ${NAMES.map((n, k) => `${n} ${span(counts[k])}`).join(", ")}`}>
              <Svg viewBox={`0 0 ${W} 92`} preserveAspectRatio="none" className="h-[92px] w-full">
                {rowY.map((y) => (
                  <Rect key={y} x={0} y={y + 6.5} width={W} height={1} className="fill-border" />
                ))}
                <Path d={line} fill="none" strokeWidth={1} vectorEffect="non-scaling-stroke" className="stroke-muted-foreground" opacity={0.6} />
                {runs.map((r) => (
                  <Rect key={r.from} x={r.from * step + 0.5} y={rowY[r.stage]} width={(r.to - r.from) * step - 1} height={14} rx={3} className={FILLS[r.stage]} opacity={r.stage === 2 ? 0.55 : 1} />
                ))}
              </Svg>
            </View>
          </View>
          <View className="ml-12 mt-2 flex-row justify-between">
            {[start, start + (end - start) / 2, end].map((h) => (
              <Text key={h} className="text-[11px] font-medium text-muted-foreground">{clock(h)}</Text>
            ))}
          </View>
        </View>

        <View className="mt-3 flex-row flex-wrap gap-3">
          {[3, 1, 2, 0].map((k) => (
            <View key={k} className="w-[47%] grow rounded-3xl border border-border p-4">
              <View className="flex-row items-center gap-2">
                <View className={`size-2.5 rounded-full ${DOTS[k]}`} />
                <Text className="text-[13px] font-medium text-muted-foreground">{NAMES[k]}</Text>
              </View>
              <Text className="mt-2 text-[22px] font-bold leading-7 tracking-tight text-foreground">{span(counts[k])}</Text>
              <Text className="text-xs text-muted-foreground">{Math.round((counts[k] / (stages.length * 10)) * 100)}% of the night</Text>
            </View>
          ))}
        </View>

        <View className="mt-6 flex-row items-baseline justify-between">
          <Text accessibilityRole="header" className="text-lg font-bold text-foreground">Bedtimes this week</Text>
          <Text className="text-[13px] text-muted-foreground">bed to wake</Text>
        </View>
        <View className="-mr-4 mt-3 flex-row">
        <View className="w-9" style={{ height: 140 }}>
          {[23, 27, 31].filter((h) => h > lo && h < hi).map((h) => (
            <Text key={h} className="absolute left-0 text-[11px] font-medium leading-4 text-muted-foreground" style={{ top: ((h - lo) / (hi - lo)) * 140 - 8 }}>{clock(h).replace(":00", "")}</Text>
          ))}
        </View>
        <View accessibilityRole="tablist" className="h-[172px] flex-1 flex-row">
          {[23, 27, 31].filter((h) => h > lo && h < hi).map((h) => (
            <View key={h} className="absolute left-0 right-0 h-px bg-border" style={{ top: ((h - lo) / (hi - lo)) * 140 }} />
          ))}
          {week.map((n) => {
            const on = n.id === night
            const top = ((n.bed - lo) / (hi - lo)) * 140
            const h = ((n.wake - n.bed) / (hi - lo)) * 140
            return (
              <Pressable key={n.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${n.name}, ${clock(n.bed)} to ${clock(n.wake)}`} onPress={() => onNightChange?.(n.id)} className="flex-1 items-center active:opacity-70">
                <View className="h-[140px] w-full items-center">
                  <View className={on ? "absolute w-5 rounded-full bg-primary" : "absolute w-5 rounded-full bg-foreground opacity-80"} style={{ top, height: h }} />
                </View>
                <Text className={on ? "mt-3 text-xs font-bold text-foreground" : "mt-3 text-xs font-medium text-muted-foreground"}>{n.short}</Text>
              </Pressable>
            )
          })}
        </View>
        </View>
      </ScrollView>
    </View>
  )
}
