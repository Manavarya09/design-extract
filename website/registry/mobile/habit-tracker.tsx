// designlang mobile: Habit tracker.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the day's ring and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg, type IconName } from "./lib/icons"

export type Habit = {
  id: string
  title: string
  /** A short line under the title: "10 minutes", "Before 11 pm". */
  detail: string
  icon: IconName
  /** Done today. */
  done: boolean
  /** The six days before today, oldest first. */
  week: boolean[]
  /** Days in a row, counting today if done. */
  streak: number
}

export type HabitTab = { id: string; label: string; icon: IconName }

export type HabitTrackerProps = {
  title?: string
  date?: string
  /** The longest current streak, shown large. */
  streak?: number
  best?: number
  /** How many habits were done each day, oldest first, ending today. Read in weeks of seven, Monday first. */
  history?: number[]
  /** The most habits a day can have, for the shading. */
  most?: number
  /** Month names placed over the grid: the week each starts in, counted from the left. */
  months?: { week: number; label: string }[]
  habits?: Habit[]
  onToggle?: (id: string) => void
  onAdd?: () => void
  tabs?: HabitTab[]
  tab?: string
  onTabChange?: (id: string) => void
}

// Seventeen weeks of made-up history, the same every time, ending on a Sunday.
const HISTORY = Array.from({ length: 119 }, (_, i) => {
  const n = (i * 7919 + 13) % 101
  const ramp = i / 119
  return Math.max(0, Math.min(5, Math.round(ramp * 3.2 + (n % 5) * 0.55 - 0.6 + (i % 7 === 5 ? -1.2 : 0))))
})

const MONTHS = [
  { week: 0, label: "Aug" },
  { week: 4, label: "Sep" },
  { week: 9, label: "Oct" },
  { week: 13, label: "Nov" },
]

const HABITS: Habit[] = [
  { id: "read", title: "Read", detail: "20 pages", icon: "bookmark", done: true, week: [true, true, true, false, true, true], streak: 23 },
  { id: "walk", title: "Walk outside", detail: "8,000 steps", icon: "compass", done: true, week: [true, true, true, true, true, true], streak: 41 },
  { id: "water", title: "Drink water", detail: "Six glasses", icon: "bolt", done: false, week: [true, false, true, true, true, false], streak: 0 },
  { id: "sleep", title: "Lights out", detail: "Before 11 pm", icon: "moon", done: false, week: [false, true, true, false, true, true], streak: 0 },
]

const TABS: HabitTab[] = [
  { id: "today", label: "Today", icon: "check" },
  { id: "stats", label: "Stats", icon: "chart" },
  { id: "you", label: "You", icon: "user" },
]

// Shading for a day's count: none, then four steps of the accent.
const SHADE = ["bg-border", "bg-primary opacity-25", "bg-primary opacity-50", "bg-primary opacity-75", "bg-primary"]
const shade = (count: number, most: number) => (count <= 0 ? SHADE[0] : SHADE[Math.min(4, Math.ceil((count / most) * 4))])

function arc(share: number) {
  const part = Math.min(Math.max(share, 0.004), 0.9999)
  const a = part * Math.PI * 2
  return `M32 6A26 26 0 ${part > 0.5 ? 1 : 0} 1 ${(32 + 26 * Math.sin(a)).toFixed(2)} ${(32 - 26 * Math.cos(a)).toFixed(2)}`
}

export function HabitTracker({
  title = "Habits",
  date = "Sunday, 6 December",
  streak = 41,
  best = 58,
  history = HISTORY,
  most = 5,
  months = MONTHS,
  habits = HABITS,
  onToggle,
  onAdd,
  tabs = TABS,
  tab = "today",
  onTabChange,
}: HabitTrackerProps) {
  const weeks: number[][] = []
  for (let i = 0; i < history.length; i += 7) weeks.push(history.slice(i, i + 7))
  const done = habits.filter((h) => h.done).length
  const active = history.filter((n) => n > 0).length

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 pb-1 pt-1">
        <View className="flex-1">
          <Text className="text-[13px] font-medium leading-[18px] text-muted-foreground">{date}</Text>
          <Text accessibilityRole="header" className="text-[34px] font-bold leading-10 tracking-tight text-foreground">{title}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Add a habit" onPress={onAdd} className="size-11 items-center justify-center rounded-full bg-foreground active:opacity-70">
          <Icon name="plus" strokeWidth={2.25} className="size-5 text-background" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="mx-5 mt-3 flex-row items-center rounded-3xl bg-foreground p-5">
          <View className="flex-1">
            <View className="flex-row items-center gap-1.5">
              <Icon name="flame" filled className="size-4 text-background" />
              <Text className="text-xs font-semibold uppercase tracking-[1.5px] text-background">Streak</Text>
            </View>
            <Text className="mt-1 text-[64px] font-bold leading-[64px] tracking-tighter text-background">{streak}</Text>
            <Text className="mt-1 text-[13px] text-background">days in a row. Best is {best}.</Text>
          </View>
          <View accessibilityRole="image" accessibilityLabel={`${done} of ${habits.length} done today`} className="size-[88px] items-center justify-center">
            <Svg viewBox="0 0 64 64" fill="none" className="absolute size-[88px]">
              <Circle cx={32} cy={32} r={26} strokeWidth={7} className="stroke-background" opacity={0.2} />
              {done > 0 ? <Path d={arc(done / Math.max(1, habits.length))} strokeWidth={7} strokeLinecap="round" className="stroke-background" /> : null}
            </Svg>
            <Text className="text-xl font-bold leading-6 text-background">{done}/{habits.length}</Text>
            <Text className="text-[11px] text-background">today</Text>
          </View>
        </View>

        <View className="mx-5 mt-6">
          <View className="flex-row items-baseline justify-between">
            <Text accessibilityRole="header" className="text-lg font-bold text-foreground">Last {weeks.length} weeks</Text>
            <Text className="text-[13px] text-muted-foreground">{active} active days</Text>
          </View>
          <View className="mt-3 h-4">
            {months.map((m) => (
              <Text key={m.label} className="absolute top-0 text-[11px] font-medium text-muted-foreground" style={{ left: `${(m.week / Math.max(1, weeks.length)) * 100}%` }}>{m.label}</Text>
            ))}
          </View>
          <View className="mt-1 flex-row gap-[3px]" accessibilityRole="image" accessibilityLabel={`Habits done each day for ${weeks.length} weeks: ${active} of ${history.length} days had at least one`}>
            {weeks.map((w, i) => (
              <View key={i} className="flex-1 gap-[3px]">
                {w.map((n, j) => (
                  <View key={j} className={`aspect-square w-full rounded-[3px] ${shade(n, most)}`} />
                ))}
              </View>
            ))}
          </View>
          <View className="mt-2 flex-row items-center justify-end gap-1">
            <Text className="mr-1 text-[11px] text-muted-foreground">Less</Text>
            {SHADE.map((s) => (
              <View key={s} className={`size-2.5 rounded-[2px] ${s}`} />
            ))}
            <Text className="ml-1 text-[11px] text-muted-foreground">More</Text>
          </View>
        </View>

        <Text accessibilityRole="header" className="mx-5 mt-6 text-lg font-bold text-foreground">Today</Text>
        <View className="mx-5 mt-2 gap-2">
          {habits.map((h) => (
            <Pressable key={h.id} accessibilityRole="checkbox" accessibilityState={{ checked: h.done }} accessibilityLabel={`${h.title}, ${h.detail}${h.streak ? `, ${h.streak} day streak` : ""}`} onPress={() => onToggle?.(h.id)} className={h.done ? "min-h-[68px] flex-row items-center gap-3 rounded-3xl border border-border bg-card px-4 active:opacity-80" : "min-h-[68px] flex-row items-center gap-3 rounded-3xl border border-border px-4 active:bg-muted"}>
              <View className={h.done ? "size-10 items-center justify-center rounded-2xl bg-primary" : "size-10 items-center justify-center rounded-2xl bg-muted"}>
                <Icon name={h.icon} className={h.done ? "size-5 text-primary-foreground" : "size-5 text-foreground"} />
              </View>
              <View className="flex-1">
                <Text numberOfLines={1} className="text-[15px] font-semibold leading-5 text-foreground">{h.title}</Text>
                <View className="mt-1 flex-row items-center gap-1">
                  {[...h.week, h.done].map((d, i) => (
                    <View key={i} className={d ? "h-1.5 w-3.5 rounded-full bg-foreground" : "h-1.5 w-3.5 rounded-full bg-border"} />
                  ))}
                  <Text numberOfLines={1} className="ml-1.5 flex-1 text-xs text-muted-foreground">{h.streak ? `${h.streak} ${h.streak === 1 ? "day" : "days"}` : h.detail}</Text>
                </View>
              </View>
              <View className={h.done ? "size-7 items-center justify-center rounded-full bg-foreground" : "size-7 rounded-full border-2 border-border"}>
                {h.done ? <Icon name="check" strokeWidth={3} className="size-4 text-background" /> : null}
              </View>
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
