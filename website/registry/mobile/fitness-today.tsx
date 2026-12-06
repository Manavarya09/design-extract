// designlang mobile: Fitness today.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the rings and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg, type IconName } from "./lib/icons"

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
  /** One or two letters under the bar: "M", "Tu". */
  short: string
  /** The full name, for the heading and for screen readers. */
  name: string
  value: number
}

export type FitnessWorkout = {
  id: string
  title: string
  /** A short line such as "5.2 km · 310 kcal". */
  detail: string
  icon?: IconName
}

export type FitnessTab = { id: string; label: string; icon: IconName }

export type FitnessTodayProps = {
  title?: string
  /** The date line above the title. */
  date?: string
  /** One or two letters shown in the avatar. */
  initials?: string
  /** The rings, outermost first. The first three are drawn. */
  goals?: FitnessGoal[]
  weekTitle?: string
  /** What the bars count, shown after the picked day's number. */
  weekUnit?: string
  week?: FitnessDay[]
  /** The id of the day whose bar is picked out. */
  day?: string
  onDayChange?: (id: string) => void
  workoutsTitle?: string
  /** Two fit side by side. */
  workouts?: FitnessWorkout[]
  /** The id of the workout that is running, if any. Its button reads Stop. */
  activeWorkout?: string
  onWorkoutPress?: (id: string) => void
  tabs?: FitnessTab[]
  /** The id of the tab that is open. */
  tab?: string
  onTabChange?: (id: string) => void
  onProfile?: () => void
}

const GOALS: FitnessGoal[] = [
  { id: "move", label: "Move", value: 420, goal: 600, unit: "kcal" },
  { id: "exercise", label: "Exercise", value: 24, goal: 30, unit: "min" },
  { id: "stand", label: "Stand", value: 7, goal: 12, unit: "hr" },
]

const WEEK: FitnessDay[] = [
  { id: "mon", short: "M", name: "Monday", value: 540 },
  { id: "tue", short: "T", name: "Tuesday", value: 610 },
  { id: "wed", short: "W", name: "Wednesday", value: 380 },
  { id: "thu", short: "T", name: "Thursday", value: 655 },
  { id: "fri", short: "F", name: "Friday", value: 290 },
  { id: "sat", short: "S", name: "Saturday", value: 720 },
  { id: "sun", short: "S", name: "Sunday", value: 420 },
]

const WORKOUTS: FitnessWorkout[] = [
  { id: "run", title: "Easy run", detail: "5.2 km · 310 kcal", icon: "bolt" },
  { id: "strength", title: "Core work", detail: "18 min · 140 kcal", icon: "flame" },
]

const TABS: FitnessTab[] = [
  { id: "today", label: "Today", icon: "flame" },
  { id: "workouts", label: "Workouts", icon: "bolt" },
  { id: "trends", label: "Trends", icon: "chart" },
  { id: "profile", label: "Profile", icon: "user" },
]

// Each ring: its radius on a 140 by 140 drawing, and the classes for its arc and its key.
const RINGS = [
  { r: 60, arc: "stroke-primary", dot: "bg-primary" },
  { r: 44, arc: "stroke-foreground", dot: "bg-foreground" },
  { r: 28, arc: "stroke-muted-foreground", dot: "bg-muted-foreground" },
]

// An arc from twelve o'clock, clockwise, for a share between 0 and 1.
function arc(r: number, share: number) {
  const part = Math.min(Math.max(share, 0.004), 0.9999)
  const angle = part * Math.PI * 2
  const x = 70 + r * Math.sin(angle)
  const y = 70 - r * Math.cos(angle)
  return `M70 ${70 - r}A${r} ${r} 0 ${part > 0.5 ? 1 : 0} 1 ${x.toFixed(2)} ${y.toFixed(2)}`
}

export function FitnessToday({
  title = "Today",
  date = "Sunday 6 December",
  initials = "RN",
  goals = GOALS,
  weekTitle = "This week",
  weekUnit = "kcal",
  week = WEEK,
  day = "sun",
  onDayChange,
  workoutsTitle = "Suggested for you",
  workouts = WORKOUTS,
  activeWorkout,
  onWorkoutPress,
  tabs = TABS,
  tab = "today",
  onTabChange,
  onProfile,
}: FitnessTodayProps) {
  const rings = goals.slice(0, RINGS.length)
  const peak = Math.max(1, ...week.map((d) => d.value))
  const picked = week.find((d) => d.id === day) ?? week[week.length - 1]

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-end justify-between px-5 pb-3 pt-2">
        <View className="flex-1">
          <Text className="text-[13px] font-medium leading-[18px] text-muted-foreground">{date}</Text>
          <Text accessibilityRole="header" className="text-[32px] font-bold leading-10 text-foreground">{title}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={onProfile} className="size-11 items-center justify-center rounded-full bg-secondary active:opacity-70">
          <Text className="text-[15px] font-semibold text-secondary-foreground">{initials}</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-4 px-5 pb-6 pt-1">
        <View className="flex-row items-center gap-5 rounded-3xl border border-border bg-card px-5 py-4">
          <View accessibilityRole="image" accessibilityLabel={rings.map((g) => `${g.label} ${g.value} of ${g.goal} ${g.unit}`).join(", ")}>
            <Svg viewBox="0 0 140 140" fill="none" className="size-[128px]">
              {rings.map((g, i) => (
                <React.Fragment key={g.id}>
                  <Circle cx={70} cy={70} r={RINGS[i].r} strokeWidth={11} className="stroke-border" />
                  <Path d={arc(RINGS[i].r, g.value / g.goal)} strokeWidth={11} strokeLinecap="round" className={RINGS[i].arc} />
                </React.Fragment>
              ))}
            </Svg>
          </View>
          <View className="flex-1 gap-2">
            {rings.map((g, i) => (
              <View key={g.id}>
                <View className="flex-row items-center gap-2">
                  <View className={`size-2.5 rounded-full ${RINGS[i].dot}`} />
                  <Text className="text-[13px] font-medium leading-[18px] text-muted-foreground">{g.label}</Text>
                </View>
                <Text numberOfLines={1} className="text-[22px] font-bold leading-7 text-foreground">
                  {g.value}
                  <Text className="text-sm font-medium text-muted-foreground"> / {g.goal} {g.unit}</Text>
                </Text>
              </View>
            ))}
          </View>
        </View>

        <View className="rounded-3xl border border-border bg-card pb-2 pt-4">
          <View className="flex-row items-end justify-between px-5">
            <View>
              <Text accessibilityRole="header" className="text-[17px] font-semibold leading-6 text-foreground">{weekTitle}</Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">{picked ? picked.name : ""}</Text>
            </View>
            {picked ? (
              <Text accessibilityLiveRegion="polite" className="text-[22px] font-bold leading-7 text-foreground">
                {picked.value}
                <Text className="text-sm font-medium text-muted-foreground"> {weekUnit}</Text>
              </Text>
            ) : null}
          </View>
          <View className="mt-3 flex-row px-2">
            {week.map((d) => {
              const on = picked ? d.id === picked.id : false
              return (
                <Pressable key={d.id} accessibilityRole="button" accessibilityLabel={`${d.name}, ${d.value} ${weekUnit}`} accessibilityState={{ selected: on }} onPress={() => onDayChange?.(d.id)} className="min-w-11 flex-1 items-center gap-1 pb-1 active:opacity-70">
                  <View className="h-[80px] w-full items-center justify-end">
                    <View className={on ? "w-5 rounded-full bg-primary" : "w-5 rounded-full bg-muted-foreground opacity-30"} style={{ height: Math.max(8, Math.round((d.value / peak) * 80)) }} />
                  </View>
                  <Text className={on ? "text-xs font-bold leading-5 text-foreground" : "text-xs font-medium leading-5 text-muted-foreground"}>{d.short}</Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        <Text accessibilityRole="header" className="mt-1 text-xl font-bold text-foreground">{workoutsTitle}</Text>
        <View className="flex-row gap-3">
          {workouts.map((w) => {
            const running = w.id === activeWorkout
            return (
              <View key={w.id} className="flex-1 rounded-3xl border border-border bg-card p-4">
                <View className="flex-row items-center gap-2">
                  <Text numberOfLines={1} className="flex-1 text-base font-semibold leading-[22px] text-foreground">{w.title}</Text>
                  <View className="size-8 items-center justify-center rounded-full bg-accent">
                    <Icon name={w.icon ?? "bolt"} className="size-[18px] text-accent-foreground" />
                  </View>
                </View>
                <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">{w.detail}</Text>
                {running ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Stop ${w.title}`} onPress={() => onWorkoutPress?.(w.id)} className="mt-3 h-11 flex-row items-center justify-center gap-2 rounded-full border border-border bg-background active:bg-muted">
                    <Icon name="pause" strokeWidth={2.25} className="size-4 text-foreground" />
                    <Text className="text-sm font-semibold text-foreground">Stop</Text>
                  </Pressable>
                ) : (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Start ${w.title}`} onPress={() => onWorkoutPress?.(w.id)} className="mt-3 h-11 flex-row items-center justify-center gap-2 rounded-full bg-primary active:opacity-80">
                    <Icon name="play" filled className="size-4 text-primary-foreground" />
                    <Text className="text-sm font-semibold text-primary-foreground">Start</Text>
                  </Pressable>
                )}
              </View>
            )
          })}
        </View>
      </ScrollView>

      <View accessibilityRole="tablist" className="flex-row border-t border-border bg-background px-2 pt-1">
        {tabs.map((item) => {
          const on = item.id === tab
          return (
            <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onTabChange?.(item.id)} className="min-h-14 flex-1 items-center justify-center gap-1 active:opacity-70">
              <Icon name={item.icon} strokeWidth={on ? 2.25 : 1.75} className={on ? "size-6 text-primary" : "size-6 text-muted-foreground"} />
              <Text className={on ? "text-[11px] font-semibold text-foreground" : "text-[11px] font-medium text-muted-foreground"}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
