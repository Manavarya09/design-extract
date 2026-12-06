// designlang mobile: Fitness today.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the rings, the charts and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg, type IconName } from "./lib/icons"

export type FitnessGoal = {
  id: string
  label: string
  value: number
  goal: number
  /** Shown after the numbers: "kcal", "min", "hr". */
  unit: string
}

export type FitnessDay = {
  id: string
  /** One letter over the small rings: "M". */
  short: string
  /** The full name, for screen readers. */
  name: string
  /** The day's three shares of their goals, each 0 to 1 or more, outermost first. */
  rings: [number, number, number]
}

export type FitnessTab = { id: string; label: string; icon: IconName }

export type FitnessTodayProps = {
  title?: string
  date?: string
  initials?: string
  /** The three rings, outermost first. */
  goals?: FitnessGoal[]
  week?: FitnessDay[]
  /** The id of the day that is open. Today is last. */
  day?: string
  onDayChange?: (id: string) => void
  /** Calories burned in each hour from 6 in the morning, for the bar chart. */
  hours?: number[]
  /** The hour now, counted from 6 (so 9 is 3 pm). Later bars are drawn empty. */
  now?: number
  heartRate?: number
  steps?: number
  onStartWorkout?: () => void
  onProfile?: () => void
  tabs?: FitnessTab[]
  tab?: string
  onTabChange?: (id: string) => void
}

const GOALS: FitnessGoal[] = [
  { id: "move", label: "Move", value: 486, goal: 600, unit: "kcal" },
  { id: "exercise", label: "Exercise", value: 24, goal: 30, unit: "min" },
  { id: "stand", label: "Stand", value: 7, goal: 12, unit: "hr" },
]

const WEEK: FitnessDay[] = [
  { id: "mon", short: "M", name: "Monday", rings: [1, 1, 0.9] },
  { id: "tue", short: "T", name: "Tuesday", rings: [0.7, 0.5, 0.8] },
  { id: "wed", short: "W", name: "Wednesday", rings: [1, 1, 1] },
  { id: "thu", short: "T", name: "Thursday", rings: [0.45, 0.3, 0.6] },
  { id: "fri", short: "F", name: "Friday", rings: [0.9, 1, 0.75] },
  { id: "sat", short: "S", name: "Saturday", rings: [1, 0.85, 1] },
  { id: "sun", short: "S", name: "Sunday", rings: [0.81, 0.8, 0.58] },
]

const HOURS = [8, 22, 64, 30, 12, 18, 44, 26, 15, 58, 96, 40, 20, 34, 16, 10, 6]

const TABS: FitnessTab[] = [
  { id: "today", label: "Today", icon: "flame" },
  { id: "workouts", label: "Workouts", icon: "bolt" },
  { id: "trends", label: "Trends", icon: "chart" },
  { id: "profile", label: "Profile", icon: "user" },
]

const ARCS = ["stroke-primary", "stroke-foreground", "stroke-muted-foreground"]
const DOTS = ["bg-primary", "bg-foreground", "bg-muted-foreground"]

// An arc from twelve o'clock, clockwise, around (c, c), for a share between 0 and 1.
function arc(c: number, r: number, share: number) {
  const part = Math.min(Math.max(share, 0.004), 0.9999)
  const angle = part * Math.PI * 2
  const x = c + r * Math.sin(angle)
  const y = c - r * Math.cos(angle)
  return `M${c} ${c - r}A${r} ${r} 0 ${part > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`
}

function Rings({ shares, size, stroke, gap, track = "stroke-border" }: { shares: number[]; size: number; stroke: number; gap: number; track?: string }) {
  const c = size / 2
  return (
    <Svg viewBox={`0 0 ${size} ${size}`} fill="none" style={{ width: size, height: size }}>
      {shares.slice(0, 3).map((s, i) => {
        const r = c - stroke / 2 - i * (stroke + gap)
        return (
          <React.Fragment key={i}>
            <Circle cx={c} cy={c} r={r} strokeWidth={stroke} className={track} />
            <Path d={arc(c, r, s)} strokeWidth={stroke} strokeLinecap="round" className={ARCS[i]} />
          </React.Fragment>
        )
      })}
    </Svg>
  )
}

export function FitnessToday({
  title = "Today",
  date = "Sunday, 6 December",
  initials = "RN",
  goals = GOALS,
  week = WEEK,
  day = "sun",
  onDayChange,
  hours = HOURS,
  now = 10,
  heartRate = 64,
  steps = 8412,
  onStartWorkout,
  onProfile,
  tabs = TABS,
  tab = "today",
  onTabChange,
}: FitnessTodayProps) {
  const rings = goals.slice(0, 3)
  const shares = rings.map((g) => g.value / g.goal)
  const lead = rings[0]
  const peak = Math.max(1, ...hours)

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 pb-1 pt-1">
        <View className="flex-1">
          <Text className="text-[13px] font-medium leading-[18px] text-muted-foreground">{date}</Text>
          <Text accessibilityRole="header" className="text-[34px] font-bold leading-10 tracking-tight text-foreground">{title}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={onProfile} className="size-11 items-center justify-center rounded-full bg-foreground active:opacity-70">
          <Text className="text-sm font-bold text-background">{initials}</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View accessibilityRole="tablist" className="mt-2 flex-row px-3">
          {week.map((d) => {
            const on = d.id === day
            return (
              <Pressable key={d.id} accessibilityRole="tab" accessibilityLabel={d.name} accessibilityState={{ selected: on }} onPress={() => onDayChange?.(d.id)} className={on ? "min-h-11 flex-1 items-center gap-1 rounded-2xl bg-card py-2" : "min-h-11 flex-1 items-center gap-1 rounded-2xl py-2 active:opacity-70"}>
                <Text className={on ? "text-xs font-bold text-foreground" : "text-xs font-medium text-muted-foreground"}>{d.short}</Text>
                <Rings shares={d.rings} size={30} stroke={3.5} gap={1.5} />
              </Pressable>
            )
          })}
        </View>

        <View className="mt-5 items-center" accessibilityRole="image" accessibilityLabel={rings.map((g) => `${g.label} ${g.value} of ${g.goal} ${g.unit}`).join(", ")}>
          <Rings shares={shares} size={252} stroke={21} gap={4} />
          <View className="absolute inset-0 items-center justify-center">
            <Text className="text-[40px] font-bold leading-[44px] tracking-tighter text-foreground">{lead ? lead.value : 0}</Text>
            <Text className="text-xs font-medium text-muted-foreground">of {lead?.goal} {lead?.unit}</Text>
          </View>
        </View>

        <View className="mt-6 flex-row px-5">
          {rings.map((g, i) => (
            <View key={g.id} className={i === 0 ? "flex-1" : "flex-1 border-l border-border pl-4"}>
              <View className="flex-row items-center gap-1.5">
                <View className={`size-2 rounded-full ${DOTS[i]}`} />
                <Text className="text-xs font-semibold uppercase tracking-[1px] text-muted-foreground">{g.label}</Text>
              </View>
              <Text numberOfLines={1} className="mt-1 text-[22px] font-bold leading-7 tracking-tight text-foreground">
                {g.value}
                <Text className="text-[13px] font-medium text-muted-foreground">/{g.goal}</Text>
              </Text>
              <Text className="text-xs text-muted-foreground">{g.unit === "kcal" ? "kcal" : g.unit === "min" ? "minutes" : "hours"}</Text>
            </View>
          ))}
        </View>

        <View className="mx-5 mt-6 rounded-3xl border border-border bg-card px-4 pb-3 pt-4">
          <View className="flex-row items-baseline justify-between">
            <Text accessibilityRole="header" className="text-[15px] font-semibold text-card-foreground">Through the day</Text>
            <Text className="text-xs font-medium text-muted-foreground">kcal per hour</Text>
          </View>
          <View className="mt-3" accessibilityRole="image" accessibilityLabel={`Most active at ${((6 + hours.indexOf(peak) + 11) % 12) + 1} ${6 + hours.indexOf(peak) < 12 ? "am" : "pm"}, ${peak} kcal`}>
            <Svg viewBox={`0 0 ${hours.length * 12} 72`} preserveAspectRatio="none" className="h-[72px] w-full">
              {hours.map((v, i) => {
                const h = Math.max(3, (v / peak) * 68)
                return <Rect key={i} x={i * 12 + 2.5} y={72 - h} width={7} height={h} rx={3.5} className={i > now ? "fill-border" : v === peak ? "fill-primary" : "fill-foreground"} opacity={i > now || v === peak ? 1 : 0.85} />
              })}
            </Svg>
            <View className="mt-1.5 h-4">
              {[[0, "6 am"], [6, "12 pm"], [12, "6 pm"]].map(([at, t]) => (
                <Text key={t} className={at === 0 ? "absolute left-0 top-0 text-[11px] font-medium text-muted-foreground" : "absolute top-0 w-12 text-center text-[11px] font-medium text-muted-foreground"} style={at === 0 ? undefined : { left: `${(((at as number) + 0.5) / hours.length) * 100}%`, marginLeft: -24 }}>{t}</Text>
              ))}
            </View>
          </View>
        </View>

        <View className="mx-5 mt-3 flex-row gap-3">
          <View className="flex-1 rounded-3xl border border-border bg-card p-4">
            <Icon name="heart" filled className="size-5 text-primary" />
            <Text className="mt-3 text-[26px] font-bold leading-8 tracking-tight text-card-foreground">{heartRate}<Text className="text-[13px] font-medium text-muted-foreground"> bpm</Text></Text>
            <Text className="text-xs text-muted-foreground">Resting heart rate</Text>
          </View>
          <View className="flex-1 rounded-3xl bg-foreground p-4">
            <Icon name="compass" className="size-5 text-background" />
            <Text className="mt-3 text-[26px] font-bold leading-8 tracking-tight text-background">{steps.toLocaleString("en-US")}</Text>
            <Text className="text-xs text-background">Steps so far</Text>
          </View>
        </View>

        <Pressable accessibilityRole="button" onPress={onStartWorkout} className="mx-5 mt-4 h-14 flex-row items-center justify-center gap-2 rounded-full bg-primary active:opacity-80">
          <Icon name="play" filled className="size-4 text-primary-foreground" />
          <Text className="text-base font-semibold text-primary-foreground">Start a workout</Text>
        </Pressable>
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
