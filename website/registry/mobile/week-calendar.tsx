// designlang mobile: Week calendar.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon } from "./lib/icons"

export type WeekDay = {
  id: string
  /** One letter for the header: "W". */
  letter: string
  date: number
  /** In full: "Wednesday 9 December". */
  label: string
}

export type WeekEvent = {
  id: string
  dayId: string
  title: string
  place?: string
  /** Hours on a 24 hour clock: 9.5 is 9:30. */
  start: number
  end: number
  /** The colour of the block, from the theme. */
  tone?: "primary" | "secondary" | "accent" | "card" | "strong"
}

export type WeekCalendarProps = {
  /** "December". */
  month?: string
  year?: string
  /** "Week 50". */
  week?: string
  days?: WeekDay[]
  events?: WeekEvent[]
  day?: string
  onDayChange?: (id: string) => void
  onPrevWeek?: () => void
  onNextWeek?: () => void
  onToday?: () => void
  todayId?: string
  /** The time now in hours. Leave out to hide the line. */
  nowHour?: number
  startHour?: number
  endHour?: number
  onOpenEvent?: (id: string) => void
  onAdd?: (dayId: string) => void
}

const DAYS: WeekDay[] = [
  { id: "mon", letter: "M", date: 7, label: "Monday 7 December" },
  { id: "tue", letter: "T", date: 8, label: "Tuesday 8 December" },
  { id: "wed", letter: "W", date: 9, label: "Wednesday 9 December" },
  { id: "thu", letter: "T", date: 10, label: "Thursday 10 December" },
  { id: "fri", letter: "F", date: 11, label: "Friday 11 December" },
  { id: "sat", letter: "S", date: 12, label: "Saturday 12 December" },
  { id: "sun", letter: "S", date: 13, label: "Sunday 13 December" },
]

const EVENTS: WeekEvent[] = [
  { id: "1", dayId: "tue", title: "Morning swim", place: "Castle Baths", start: 7.5, end: 8.5, tone: "card" },
  { id: "2", dayId: "tue", title: "Roadmap review", place: "Room 4B", start: 9, end: 10.5, tone: "primary" },
  { id: "3", dayId: "tue", title: "Call with Okafor & Lin", place: "Video", start: 10, end: 11, tone: "secondary" },
  { id: "4", dayId: "tue", title: "Lunch with Priya", place: "Fig and Olive", start: 12.5, end: 13.5, tone: "accent" },
  { id: "5", dayId: "tue", title: "Deep work", start: 14, end: 16.5, tone: "strong" },
  { id: "6", dayId: "tue", title: "Hiring sync", place: "Room 2A", start: 15, end: 15.75, tone: "card" },
  { id: "7", dayId: "tue", title: "Pick up Theo", place: "Hillside School", start: 17.25, end: 17.75, tone: "secondary" },
]

const HOUR = 60
const GUTTER = 48

const TONES = {
  primary: { box: "bg-primary", title: "text-primary-foreground", line: "text-primary-foreground" },
  secondary: { box: "bg-secondary", title: "text-secondary-foreground", line: "text-secondary-foreground" },
  accent: { box: "bg-accent", title: "text-accent-foreground", line: "text-accent-foreground" },
  card: { box: "border border-border bg-card pl-3.5", title: "text-card-foreground", line: "text-muted-foreground" },
  strong: { box: "bg-foreground", title: "text-background", line: "text-background" },
}

const clock = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`
const length = (h: number) => (h >= 1 ? `${Math.floor(h)}h${h % 1 ? ` ${Math.round((h % 1) * 60)}m` : ""}` : `${Math.round(h * 60)}m`)

// Events that overlap share the width: each gets a column within its cluster.
function lay(list: WeekEvent[]) {
  const sorted = [...list].sort((a, b) => a.start - b.start || b.end - a.end)
  const placed: { e: WeekEvent; col: number; cols: number }[] = []
  let cluster: { e: WeekEvent; col: number; cols: number }[] = []
  let ends: number[] = []
  let reach = -1
  const close = () => cluster.forEach((c) => (c.cols = ends.length))
  for (const e of sorted) {
    if (e.start >= reach) {
      close()
      cluster = []
      ends = []
    }
    let col = ends.findIndex((end) => end <= e.start)
    if (col < 0) col = ends.length
    ends[col] = e.end
    const item = { e, col, cols: 1 }
    cluster.push(item)
    placed.push(item)
    reach = Math.max(reach, e.end)
  }
  close()
  return placed
}

export function WeekCalendar({
  month = "December",
  year = "2026",
  week = "Week 50",
  days = DAYS,
  events = EVENTS,
  day = "tue",
  onDayChange,
  onPrevWeek,
  onNextWeek,
  onToday,
  todayId = "tue",
  nowHour = 11.4,
  startHour = 7,
  endHour = 19,
  onOpenEvent,
  onAdd,
}: WeekCalendarProps) {
  const open = days.find((d) => d.id === day) ?? days[0]
  const list = events.filter((e) => e.dayId === open?.id)
  const booked = list.reduce((s, e) => s + (e.end - e.start), 0)
  const placed = lay(list)
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i)
  const showNow = open?.id === todayId && nowHour !== undefined && nowHour >= startHour && nowHour <= endHour
  const span = endHour - startHour
  const next = showNow ? list.filter((e) => e.start >= nowHour!).sort((a, b) => a.start - b.start)[0] : undefined

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-5 pt-1">
        <View className="flex-1">
          <Text className="text-[13px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">{`${week}, ${year}`}</Text>
          <Text accessibilityRole="header" className="text-[34px] font-bold leading-[40px] tracking-tight text-foreground">{month}</Text>
        </View>
        <Pressable accessibilityRole="button" onPress={onToday} className="mr-1 h-11 items-center justify-center rounded-full border border-border px-4 active:bg-muted">
          <Text className="text-[13px] font-semibold text-foreground">Today</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Previous week" onPress={onPrevWeek} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-[22px] text-foreground" />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Next week" onPress={onNextWeek} className="-mr-2 size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-right" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      <View accessibilityRole="tablist" className="mt-3 flex-row px-3">
        {days.map((d) => {
          const on = d.id === open?.id
          const today = d.id === todayId
          const load = Math.min(1, events.filter((e) => e.dayId === d.id).reduce((s, e) => s + (e.end - e.start), 0) / 8)
          return (
            <Pressable key={d.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${d.label}${today ? ", today" : ""}, ${load ? `${Math.round(load * 8)} hours booked` : "free"}`} onPress={() => onDayChange?.(d.id)} className="flex-1 items-center gap-1.5 py-1 active:opacity-70">
              <Text className={today ? "text-[11px] font-bold text-foreground" : "text-[11px] font-semibold text-muted-foreground"}>{d.letter}</Text>
              <View className={on ? "size-10 items-center justify-center rounded-full bg-primary" : today ? "size-10 items-center justify-center rounded-full border-2 border-foreground" : "size-10 items-center justify-center rounded-full"}>
                <Text className={on ? "text-[17px] font-bold text-primary-foreground" : "text-[17px] font-semibold text-foreground"}>{d.date}</Text>
              </View>
              <View className="h-1 w-6 overflow-hidden rounded-full bg-border">
                <View className="h-full rounded-full bg-foreground" style={{ width: `${load * 100}%` }} />
              </View>
            </Pressable>
          )
        })}
      </View>

      <View className="mx-5 mt-3 flex-row items-center gap-3 rounded-2xl bg-card px-4 py-3">
        <View className="flex-1">
          <Text numberOfLines={1} className="text-[15px] font-bold text-card-foreground">{open?.label}</Text>
          <Text className="text-[13px] text-muted-foreground">{list.length ? `${list.length} events, ${length(booked)} booked` : "Nothing booked"}</Text>
        </View>
        {next ? (
          <View className="items-end">
            <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-muted-foreground">Next</Text>
            <Text className="text-[13px] font-semibold text-card-foreground">{`${clock(next.start)}, in ${length(next.start - nowHour!)}`}</Text>
          </View>
        ) : null}
      </View>

      <ScrollView className="mt-3 flex-1" contentContainerClassName="pb-28 pl-3 pr-5 pt-3">
        <View style={{ height: span * HOUR + 12 }}>
          {hours.map((h) => (
            <View key={h} className="absolute left-0 right-0 flex-row items-center" style={{ top: (h - startHour) * HOUR }}>
              <Text className="text-right text-[11px] font-medium text-muted-foreground" style={{ width: GUTTER - 10 }}>{`${h}:00`}</Text>
              <View className="ml-2.5 h-px flex-1 bg-border" />
            </View>
          ))}

          <View className="absolute bottom-0 right-0 top-0" style={{ left: GUTTER }}>
            {placed.map(({ e, col, cols }) => {
              const tone = TONES[e.tone ?? "card"]
              const height = Math.max(44, (e.end - e.start) * HOUR - 3)
              const roomy = height >= 58
              // Side by side and short, the title gets both lines and the grid gives the time.
              const narrowTime = cols > 1 && height >= 50 && height < 80
              return (
                <View key={e.id} className={col ? "absolute pl-[3px]" : "absolute"} style={{ top: (e.start - startHour) * HOUR + 7.5, height, left: `${(col / cols) * 100}%`, width: `${100 / cols}%` }}>
                <Pressable accessibilityRole="button" accessibilityLabel={`${e.title}, ${clock(e.start)} to ${clock(e.end)}${e.place ? `, ${e.place}` : ""}`} onPress={() => onOpenEvent?.(e.id)} className={`flex-1 overflow-hidden rounded-[14px] px-2.5 active:opacity-80 ${roomy ? "py-2" : "justify-center"} ${tone.box}`}>
                  {e.tone === "card" || !e.tone ? <View className="absolute bottom-2 left-1.5 top-2 w-[3px] rounded-full bg-primary" /> : null}
                  <Text numberOfLines={narrowTime || (roomy && cols === 1) ? 2 : 1} className={`text-[13px] font-semibold leading-[17px] ${tone.title}`}>{e.title}</Text>
                  {narrowTime ? null : <Text numberOfLines={1} className={`text-[11px] leading-4 ${tone.line}`}>{roomy && e.place && cols === 1 ? `${clock(e.start)} to ${clock(e.end)}, ${e.place}` : `${clock(e.start)} to ${clock(e.end)}`}</Text>}
                  {roomy && e.place && cols > 1 && height >= 80 ? <Text numberOfLines={1} className={`text-[11px] leading-4 ${tone.line}`}>{e.place}</Text> : null}
                </Pressable>
                </View>
              )
            })}
          </View>

          {showNow ? (
            <View className="absolute left-0 right-0 flex-row items-center" style={{ top: (nowHour! - startHour) * HOUR - 2 }} accessibilityLabel={`Now, ${clock(nowHour!)}`}>
              <View style={{ width: GUTTER - 5 }} />
              <View className="size-2.5 rounded-full bg-foreground" />
              <View className="h-0.5 flex-1 bg-foreground" />
            </View>
          ) : null}
        </View>
      </ScrollView>

      <Pressable accessibilityRole="button" accessibilityLabel={`Add an event on ${open?.label}`} onPress={() => open && onAdd?.(open.id)} className="absolute bottom-5 right-5 h-14 flex-row items-center gap-2 rounded-full border-2 border-background bg-primary pl-4 pr-5 shadow-lg active:opacity-80">
        <Icon name="plus" strokeWidth={2.25} className="size-[22px] text-primary-foreground" />
        <Text className="text-[15px] font-semibold text-primary-foreground">New event</Text>
      </Pressable>
    </View>
  )
}
