// designlang mobile: Calendar day.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon } from "./lib/icons"

export type CalendarDayItem = {
  id: string
  /** Short, for the strip: "Mon". */
  weekday: string
  /** In full, for the title: "Wednesday". */
  name: string
  /** The day of the month. */
  date: number
  /** In full, for screen readers: "Wednesday 9 December". */
  label: string
}

export type CalendarEvent = {
  id: string
  /** The id of the day it belongs to. */
  dayId: string
  title: string
  place?: string
  /** Hours on a 24 hour clock, with minutes as a fraction: 9.5 is 9:30. */
  start: number
  end: number
  tone?: "primary" | "secondary" | "accent"
}

export type CalendarDayProps = {
  /** Shown small above the title: "December 2026". */
  month?: string
  days?: CalendarDayItem[]
  events?: CalendarEvent[]
  /** The day shown first. */
  initialDayId?: string
  /** Marked in the strip, and the day the current time line is drawn on. */
  todayId?: string
  /** The current time in hours, 13.25 for 13:15. Leave out to hide the line. */
  nowHour?: number
  /** The first and last hour on the timeline. */
  startHour?: number
  endHour?: number
  /** Gaps between events at least this long, in hours, are marked as free. */
  minFreeHours?: number
  onSelectDay?: (dayId: string) => void
  /** Called with the day on show when the add button is pressed. */
  onAddEvent?: (dayId: string) => void
  onOpenEvent?: (id: string) => void
}

const DAYS: CalendarDayItem[] = [
  { id: "mon", weekday: "Mon", name: "Monday", date: 7, label: "Monday 7 December" },
  { id: "tue", weekday: "Tue", name: "Tuesday", date: 8, label: "Tuesday 8 December" },
  { id: "wed", weekday: "Wed", name: "Wednesday", date: 9, label: "Wednesday 9 December" },
  { id: "thu", weekday: "Thu", name: "Thursday", date: 10, label: "Thursday 10 December" },
  { id: "fri", weekday: "Fri", name: "Friday", date: 11, label: "Friday 11 December" },
  { id: "sat", weekday: "Sat", name: "Saturday", date: 12, label: "Saturday 12 December" },
  { id: "sun", weekday: "Sun", name: "Sunday", date: 13, label: "Sunday 13 December" },
]

const EVENTS: CalendarEvent[] = [
  { id: "1", dayId: "wed", title: "Team stand-up", place: "Elm room", start: 9, end: 9.75, tone: "secondary" },
  { id: "2", dayId: "wed", title: "Design review", place: "Studio, second floor", start: 10, end: 11.5, tone: "primary" },
  { id: "3", dayId: "wed", title: "Lunch with Amara", place: "Corner Table", start: 13, end: 14, tone: "accent" },
  { id: "4", dayId: "wed", title: "Planning workshop", place: "Elm room", start: 14.5, end: 16.5, tone: "secondary" },
]

// The height of one hour on the timeline, in points.
const HOUR = 64

const TONES = {
  primary: { box: "bg-primary", title: "text-primary-foreground", bar: "bg-primary-foreground" },
  secondary: { box: "bg-secondary", title: "text-secondary-foreground", bar: "bg-secondary-foreground" },
  accent: { box: "bg-accent", title: "text-accent-foreground", bar: "bg-accent-foreground" },
} as const

const clock = (hours: number) => {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return `${h}:${m < 10 ? "0" : ""}${m}`
}
const length = (hours: number) => {
  const h = Math.floor(hours)
  const m = Math.round((hours - h) * 60)
  return [h ? `${h} h` : "", m ? `${m} min` : ""].filter(Boolean).join(" ")
}

export function CalendarDay({
  month = "December 2026",
  days = DAYS,
  events = EVENTS,
  initialDayId = "wed",
  todayId = "wed",
  nowHour = 12.75,
  startHour = 8,
  endHour = 18,
  minFreeHours = 1,
  onSelectDay,
  onAddEvent,
  onOpenEvent,
}: CalendarDayProps) {
  const [dayId, setDayId] = React.useState(initialDayId)
  const day = days.find((d) => d.id === dayId) ?? days[0]
  const agenda = events.filter((e) => e.dayId === day.id).sort((a, b) => a.start - b.start)
  const busy = new Set(events.map((e) => e.dayId))

  // The free stretches between one event's end and the next one's start.
  const gaps = agenda
    .slice(1)
    .map((next, i) => ({ start: agenda[i].end, end: next.start }))
    .filter((gap) => gap.end - gap.start >= minFreeHours)

  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i)
  const y = (hour: number) => (hour - startHour) * HOUR
  const showNow = day.id === todayId && nowHour !== undefined && nowHour >= startHour && nowHour <= endHour

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 pt-3">
        <View className="flex-1">
          <Text className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{month}</Text>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" numberOfLines={1} className="mt-0.5 text-[28px] font-bold leading-9 text-foreground">{day.name} {day.date}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Add an event on ${day.label}`} onPress={() => onAddEvent?.(day.id)} className="size-12 items-center justify-center rounded-full bg-primary active:opacity-80">
          <Icon name="plus" strokeWidth={2.25} className="size-6 text-primary-foreground" />
        </Pressable>
      </View>

      <View className="mt-4 flex-row border-b border-border px-3 pb-3">
        {days.map((d) => {
          const on = d.id === day.id
          const isNow = d.id === todayId
          return (
            <Pressable
              key={d.id}
              accessibilityRole="button"
              accessibilityLabel={`${d.label}${d.id === todayId ? ", today" : ""}${busy.has(d.id) ? ", has events" : ""}`}
              accessibilityState={{ selected: on }}
              onPress={() => { setDayId(d.id); onSelectDay?.(d.id) }}
              className="min-h-11 flex-1 items-center gap-1.5 active:opacity-70"
            >
              <Text className={isNow ? "text-[13px] font-bold text-foreground" : "text-[13px] font-medium text-muted-foreground"}>{d.weekday}</Text>
              <View className={on ? "size-10 items-center justify-center rounded-full bg-primary" : isNow ? "size-10 items-center justify-center rounded-full border border-border bg-card" : "size-10 items-center justify-center rounded-full"}>
                <Text className={on ? "text-[17px] font-bold text-primary-foreground" : "text-[17px] font-medium text-foreground"}>{d.date}</Text>
              </View>
              <View className={busy.has(d.id) ? "size-1.5 rounded-full bg-primary" : "size-1.5"} />
            </Pressable>
          )
        })}
      </View>

      <View className="flex-row items-center justify-between px-5 py-3">
        <Text className="text-[15px] font-semibold text-foreground">{agenda.length ? `${agenda.length} ${agenda.length === 1 ? "event" : "events"}` : "Nothing planned"}</Text>
        <Text className="text-[15px] text-muted-foreground">
          {agenda.length ? `${clock(agenda[0].start)} to ${clock(agenda[agenda.length - 1].end)}` : "Free all day"}
        </Text>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-8 pt-2">
        <View>
          {hours.map((h) => (
            <View key={h} style={{ height: h === endHour ? 16 : HOUR }} className="flex-row">
              <Text className="-mt-2 w-14 text-[13px] leading-4 text-muted-foreground">{clock(h)}</Text>
              <View className="h-px flex-1 bg-border" />
            </View>
          ))}

          <View className="absolute inset-y-0 left-14 right-0">
            {gaps.map((gap) => (
              <View key={gap.start} style={{ top: y(gap.start) + 6, height: (gap.end - gap.start) * HOUR - 12 }} className="absolute left-0 right-0 flex-row items-center justify-center gap-2 rounded-2xl border border-dashed border-border bg-background">
                <Icon name="clock" className="size-4 text-muted-foreground" />
                <Text className="text-sm font-medium text-muted-foreground">Free for {length(gap.end - gap.start)}</Text>
              </View>
            ))}

            {agenda.map((e) => {
              const paint = TONES[e.tone ?? "secondary"]
              const tall = e.end - e.start >= 1
              return (
                <Pressable
                  key={e.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${e.title}, ${clock(e.start)} to ${clock(e.end)}${e.place ? `, ${e.place}` : ""}`}
                  onPress={() => onOpenEvent?.(e.id)}
                  style={{ top: y(e.start) + 1, height: Math.max(44, (e.end - e.start) * HOUR - 2) }}
                  className={`absolute left-0 right-0 flex-row gap-3 overflow-hidden rounded-2xl border border-border px-3 py-2.5 active:opacity-80 ${paint.box}`}
                >
                  <View className={`w-1 rounded-full opacity-60 ${paint.bar}`} />
                  <View className={tall ? "flex-1" : "flex-1 flex-row items-center gap-2"}>
                    <Text numberOfLines={1} className={`text-base font-semibold leading-5 ${paint.title} ${tall ? "" : "flex-1"}`}>{e.title}</Text>
                    <Text numberOfLines={1} className={`text-[13px] leading-5 ${paint.title} ${tall ? "mt-0.5" : ""}`}>
                      {clock(e.start)} to {clock(e.end)}{tall && e.place ? `  ·  ${e.place}` : ""}
                    </Text>
                  </View>
                </Pressable>
              )
            })}

            {showNow ? (
              <View accessibilityRole="image" accessibilityLabel={`Now, ${clock(nowHour)}`} style={{ top: y(nowHour) - 5 }} className="absolute -left-1.5 right-0 h-2.5 flex-row items-center">
                <View className="size-2.5 rounded-full bg-foreground" />
                <View className="h-0.5 flex-1 bg-foreground" />
              </View>
            ) : null}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
