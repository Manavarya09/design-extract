// designlang mobile: Calendar day.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon } from "./lib/icons"

export type CalendarDayItem = {
  id: string
  /** One or three letters, for the strip: "W". */
  weekday: string
  /** In full, for the heading: "Wednesday". */
  name: string
  /** The day of the month. */
  date: number
  /** In full, for screen readers: "Wednesday 9 December". */
  label: string
}

export type CalendarEvent = {
  id: string
  /** The day it falls on. */
  dayId: string
  title: string
  place?: string
  /** Hours on a 24 hour clock, with minutes as a fraction: 9.5 is 9:30. */
  start: number
  end: number
  /** primary: the accent. strong: inverted. soft: a card with an accent edge. */
  tone?: "primary" | "strong" | "soft"
  /** Initials of the people going. Up to three are shown. */
  people?: string[]
}

export type CalendarDayProps = {
  /** Shown above the heading: "December 2026". */
  month?: string
  days?: CalendarDayItem[]
  events?: CalendarEvent[]
  /** The id of the day on show. */
  day?: string
  onDayChange?: (id: string) => void
  /** The id of today, which gets the line for the time now. */
  todayId?: string
  /** The time now in hours, 13.25 for 13:15. Leave out to hide the line. */
  nowHour?: number
  /** The hours the timeline covers. */
  startHour?: number
  endHour?: number
  onAddEvent?: (dayId: string) => void
  onOpenEvent?: (id: string) => void
  onSearch?: () => void
}

const DAYS: CalendarDayItem[] = [
  { id: "mon", weekday: "M", name: "Monday", date: 7, label: "Monday 7 December" },
  { id: "tue", weekday: "T", name: "Tuesday", date: 8, label: "Tuesday 8 December" },
  { id: "wed", weekday: "W", name: "Wednesday", date: 9, label: "Wednesday 9 December" },
  { id: "thu", weekday: "T", name: "Thursday", date: 10, label: "Thursday 10 December" },
  { id: "fri", weekday: "F", name: "Friday", date: 11, label: "Friday 11 December" },
  { id: "sat", weekday: "S", name: "Saturday", date: 12, label: "Saturday 12 December" },
  { id: "sun", weekday: "S", name: "Sunday", date: 13, label: "Sunday 13 December" },
]

const EVENTS: CalendarEvent[] = [
  { id: "1", dayId: "wed", title: "Team stand-up", place: "Elm room", start: 9, end: 9.5, tone: "soft" },
  { id: "2", dayId: "wed", title: "Design review", place: "Studio, second floor", start: 10, end: 11.5, tone: "primary", people: ["AO", "TK", "MR", "JL"] },
  { id: "3", dayId: "wed", title: "Lunch with Amara", place: "Corner Table", start: 12.5, end: 13.5, tone: "soft", people: ["AO"] },
  { id: "4", dayId: "wed", title: "Planning workshop", place: "Elm room", start: 14, end: 16, tone: "strong", people: ["TK", "MR"] },
]

const HOUR = 64

const clock = (h: number) => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, "0")}`
const length = (h: number) => (h >= 1 ? `${Math.floor(h)}h${h % 1 ? ` ${Math.round((h % 1) * 60)}m` : ""}` : `${Math.round(h * 60)}m`)

const TONES = {
  primary: { box: "bg-primary", title: "text-primary-foreground", line: "text-primary-foreground", chip: "border-primary bg-background", chipText: "text-foreground" },
  strong: { box: "bg-foreground", title: "text-background", line: "text-background", chip: "border-foreground bg-background", chipText: "text-foreground" },
  soft: { box: "border border-border bg-card", title: "text-card-foreground", line: "text-muted-foreground", chip: "border-card bg-foreground", chipText: "text-background" },
}

export function CalendarDay({
  month = "December 2026",
  days = DAYS,
  events = EVENTS,
  day = "wed",
  onDayChange,
  todayId = "wed",
  nowHour = 13.75,
  startHour = 8,
  endHour = 18,
  onAddEvent,
  onOpenEvent,
  onSearch,
}: CalendarDayProps) {
  const open = days.find((d) => d.id === day) ?? days[0]
  const list = events.filter((e) => e.dayId === open?.id).sort((a, b) => a.start - b.start)
  const booked = list.reduce((sum, e) => sum + (e.end - e.start), 0)
  const hours = Array.from({ length: endHour - startHour + 1 }, (_, i) => startHour + i)
  const showNow = open?.id === todayId && nowHour !== undefined && nowHour >= startHour && nowHour <= endHour

  return (
    <View className="flex-1 bg-background">
      <View className="px-5 pt-1">
        <View className="flex-row items-center justify-between">
          <Text className="text-[13px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">{month}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Search events" onPress={onSearch} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="search" className="size-[22px] text-foreground" />
          </Pressable>
        </View>
        <View className="flex-row items-end gap-3">
          <Text className="text-[64px] font-bold leading-[64px] tracking-tighter text-foreground">{open?.date}</Text>
          <View className="flex-1 pb-1.5">
            <Text accessibilityRole="header" numberOfLines={1} className="text-xl font-bold leading-6 text-foreground">{open?.name}</Text>
            <Text className="text-[13px] leading-[18px] text-muted-foreground">{list.length ? `${list.length} events, ${length(booked)} booked` : "Nothing booked"}</Text>
          </View>
        </View>
      </View>

      <View accessibilityRole="tablist" className="mt-4 flex-row gap-1 px-3">
        {days.map((d) => {
          const on = d.id === open?.id
          const busy = events.some((e) => e.dayId === d.id)
          return (
            <Pressable key={d.id} accessibilityRole="tab" accessibilityLabel={`${d.label}${busy ? ", has events" : ""}`} accessibilityState={{ selected: on }} onPress={() => onDayChange?.(d.id)} className={on ? "h-[68px] flex-1 items-center justify-center gap-1 rounded-full bg-foreground" : "h-[68px] flex-1 items-center justify-center gap-1 rounded-full active:bg-muted"}>
              <Text className={on ? "text-[11px] font-semibold text-background" : "text-[11px] font-semibold text-muted-foreground"}>{d.weekday}</Text>
              <Text className={on ? "text-[17px] font-bold text-background" : "text-[17px] font-semibold text-foreground"}>{d.date}</Text>
              <View className={busy ? (on ? "size-1 rounded-full bg-background" : "size-1 rounded-full bg-primary") : "size-1"} />
            </Pressable>
          )
        })}
      </View>

      <ScrollView className="mt-3 flex-1 border-t border-border" contentContainerClassName="px-5 pb-24 pt-4">
        <View style={{ height: (endHour - startHour) * HOUR + 12 }}>
          {hours.map((h) => (
            <View key={h} className="absolute left-0 right-0 flex-row items-center gap-3" style={{ top: (h - startHour) * HOUR }}>
              <Text className="w-10 text-right text-[11px] font-medium text-muted-foreground">{`${h}:00`}</Text>
              <View className="h-px flex-1 bg-border" />
            </View>
          ))}

          {list.map((e) => {
            const tone = TONES[e.tone ?? "soft"]
            const height = Math.max(44, (e.end - e.start) * HOUR - 4)
            const short = height < 56
            return (
              <Pressable key={e.id} accessibilityRole="button" accessibilityLabel={`${e.title}, ${clock(e.start)} to ${clock(e.end)}${e.place ? `, ${e.place}` : ""}${e.people?.length ? `, ${e.people.length} going` : ""}`} onPress={() => onOpenEvent?.(e.id)} className={`absolute right-0 overflow-hidden rounded-2xl px-3 active:opacity-80 ${tone.box} ${short ? "flex-row items-center gap-2" : "py-2.5"} ${e.tone === "soft" || !e.tone ? "pl-4" : ""}`} style={{ left: 52, top: (e.start - startHour) * HOUR + 7, height }}>
                {e.tone === "soft" || !e.tone ? <View className="absolute bottom-2 left-1.5 top-2 w-[3px] rounded-full bg-primary" /> : null}
                <Text numberOfLines={1} className={`${short ? "flex-1" : ""} text-[15px] font-semibold leading-5 ${tone.title}`}>{e.title}</Text>
                <Text numberOfLines={1} className={`text-xs leading-4 ${tone.line}`}>{short ? clock(e.start) : `${clock(e.start)} to ${clock(e.end)}${e.place ? `, ${e.place}` : ""}`}</Text>
                {!short && e.people?.length && height >= 84 ? (
                  <View className="mt-auto flex-row items-center">
                    {e.people.slice(0, 3).map((p, i) => (
                      <View key={p} className={`size-8 items-center justify-center rounded-full border-2 ${tone.chip}`} style={{ marginLeft: i ? -6 : 0 }}>
                        <Text className={`text-[10px] font-bold ${tone.chipText}`}>{p}</Text>
                      </View>
                    ))}
                    {e.people.length > 3 ? <Text className={`ml-1.5 text-xs font-semibold ${tone.line}`}>+{e.people.length - 3}</Text> : null}
                  </View>
                ) : null}
              </Pressable>
            )
          })}

          {showNow ? (
            <View className="absolute left-0 right-0 flex-row items-center" style={{ top: (nowHour! - startHour) * HOUR - 9 }} accessibilityLabel={`Now, ${clock(nowHour!)}`}>
              <View className="w-11 items-center rounded-full bg-primary py-0.5">
                <Text className="text-[11px] font-bold text-primary-foreground">{clock(nowHour!)}</Text>
              </View>
              <View className="size-2 rounded-full bg-primary" />
              <View className="h-0.5 flex-1 bg-primary" />
            </View>
          ) : null}
        </View>
      </ScrollView>

      <Pressable accessibilityRole="button" accessibilityLabel={`Add an event on ${open?.label}`} onPress={() => open && onAddEvent?.(open.id)} className="absolute bottom-5 right-5 size-14 items-center justify-center rounded-full border-2 border-background bg-primary shadow-lg active:opacity-80">
        <Icon name="plus" strokeWidth={2.25} className="size-6 text-primary-foreground" />
      </Pressable>
    </View>
  )
}
