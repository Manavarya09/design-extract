// designlang mobile: Trip itinerary.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the drawn route map and the icons in ./lib/icons.
// The header shows a photograph when it is given one, and a drawing when not.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg, type IconName } from "./lib/icons"

export type TripItem = {
  id: string
  /** "09:40". */
  time: string
  icon: IconName
  title: string
  place: string
  /** A short line under the place: "Terminal 1, 2h 35m". */
  detail?: string
  /** "Confirmed", "Ref TP4K9Q", "Pay at the door". */
  status?: string
  /** Confirmed items get a filled chip. */
  confirmed?: boolean
  /** Where it sits on the route map, from 0 to 1 across and down. */
  at?: [number, number]
}

export type TripDay = {
  id: string
  /** "Day 1". */
  label: string
  /** "Thu 17". */
  short: string
  /** "Thursday 17 December". */
  date: string
  /** A few words for the day: "Arrival and Alfama". */
  theme?: string
  /** "6.4 km, mostly on foot". */
  distance?: string
  items: TripItem[]
}

export type TripItineraryProps = {
  name?: string
  /** "Portugal, 4 days". */
  kicker?: string
  dates?: string
  /** Initials of the people going. */
  travellers?: string[]
  /** The address of the header photograph. */
  image?: string
  imageLabel?: string
  days?: TripDay[]
  day?: string
  onDayChange?: (id: string) => void
  onBack?: () => void
  onShare?: () => void
  onOpenItem?: (id: string) => void
  onOpenMap?: () => void
}

const DAYS: TripDay[] = [
  {
    id: "d1",
    label: "Day 1",
    short: "Thu 17",
    date: "Thursday 17 December",
    theme: "Arrival and Alfama",
    distance: "5.8 km, mostly on foot",
    items: [
      { id: "f", time: "09:40", icon: "send", title: "Flight TP 1337 to Lisbon", place: "Lisbon Airport, Terminal 1", detail: "Lands 11:15, seat 14A", status: "Ref TP4K9Q", confirmed: true, at: [0.88, 0.12] },
      { id: "h", time: "13:00", icon: "home", title: "Check in at Casa Azulejo", place: "Rua das Flores 42, Chiado", detail: "3 nights, breakfast included", status: "Confirmed", confirmed: true, at: [0.34, 0.5] },
      { id: "l", time: "14:30", icon: "flame", title: "Lunch at Tasca do Rio", place: "Largo do Chafariz, Alfama", detail: "Table for two", status: "Confirmed", confirmed: true, at: [0.62, 0.62] },
      { id: "m", time: "16:30", icon: "image", title: "National Tile Museum", place: "Rua da Madre de Deus 4", detail: "Open until 18:00", status: "Tickets at the door", at: [0.84, 0.4] },
      { id: "d", time: "20:30", icon: "star", title: "Dinner at Mira Douro", place: "Rua de Sao Tome 8, Alfama", detail: "Fado from 21:30", status: "Ref MD-2210", confirmed: true, at: [0.58, 0.36] },
    ],
  },
  { id: "d2", label: "Day 2", short: "Fri 18", date: "Friday 18 December", theme: "Sintra", items: [] },
  { id: "d3", label: "Day 3", short: "Sat 19", date: "Saturday 19 December", theme: "Belem and the river", items: [] },
  { id: "d4", label: "Day 4", short: "Sun 20", date: "Sunday 20 December", theme: "Home", items: [] },
]

// A street plan, for the route map: the river along the foot, a park and a few streets.
function Streets() {
  const roads = ["M0 70C80 64 150 82 320 66", "M0 106C90 98 200 110 320 94", "M96 0C104 50 92 100 110 130", "M196 0C188 46 214 90 200 126", "M264 0C276 40 252 84 270 116", "M30 0L60 130"]
  return (
    <>
      <Rect x={0} y={0} width={320} height={160} className="fill-muted" />
      <Path d="M14 14h66v42H14z" className="fill-muted-foreground" opacity={0.18} />
      <Path d="M214 76h36v24h-36z" className="fill-muted-foreground" opacity={0.18} />
      <Path d="M0 132C60 120 110 138 170 128S270 112 320 120V160H0Z" className="fill-muted-foreground" opacity={0.3} />
      {roads.map((d) => (
        <Path key={d} d={d} fill="none" strokeWidth={6} strokeLinecap="round" className="stroke-border" />
      ))}
      {roads.map((d) => (
        <Path key={`${d}-in`} d={d} fill="none" strokeWidth={3.5} strokeLinecap="round" className="stroke-card" />
      ))}
    </>
  )
}

export function TripItinerary({
  name = "Lisbon long weekend",
  kicker = "Portugal, 4 days",
  dates = "Thu 17 to Sun 20 December",
  travellers = ["NK", "JR"],
  image,
  imageLabel,
  days = DAYS,
  day = "d1",
  onDayChange,
  onBack,
  onShare,
  onOpenItem,
  onOpenMap,
}: TripItineraryProps) {
  const open = days.find((d) => d.id === day) ?? days[0]
  const items = open?.items ?? []
  const plans = days.reduce((s, d) => s + d.items.length, 0)
  const points = items.filter((i) => i.at)
  const route = points.map((p, i) => `${i ? "L" : "M"}${(p.at![0] * 320).toFixed(1)} ${(p.at![1] * 160).toFixed(1)}`).join("")

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="pb-8">
        <View className="h-[300px] w-full bg-muted">
          {image ? (
            <Image source={{ uri: image }} accessibilityLabel={imageLabel ?? name} className="h-[300px] w-full" />
          ) : (
            <View accessibilityRole="image" accessibilityLabel={name} className="h-[300px] w-full">
              <Svg viewBox="0 0 390 300" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
                <Rect x={0} y={0} width={390} height={300} className="fill-muted" />
                <Circle cx={290} cy={92} r={38} className="fill-primary" />
                <Path d="M0 200L80 150L150 190L240 120L320 180L390 150V300H0Z" className="fill-border" />
                <Path d="M0 240L100 200L190 236L290 196L390 230V300H0Z" className="fill-muted-foreground" opacity={0.5} />
              </Svg>
            </View>
          )}
          <View className="absolute left-0 right-0 top-1 flex-row justify-between px-4">
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full bg-background active:opacity-80">
              <Icon name="chevron-left" className="size-6 text-foreground" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Share the trip" onPress={onShare} className="size-11 items-center justify-center rounded-full bg-background active:opacity-80">
              <Icon name="share" className="size-5 text-foreground" />
            </Pressable>
          </View>
        </View>

        <View className="mx-4 -mt-24 rounded-3xl border border-border bg-card p-5 shadow-lg">
          <Text className="text-xs font-semibold uppercase tracking-[1.5px] text-muted-foreground">{kicker}</Text>
          <Text accessibilityRole="header" className="mt-1 text-[30px] font-bold leading-[34px] tracking-tight text-card-foreground">{name}</Text>
          <View className="mt-2 flex-row items-center gap-1.5">
            <Icon name="calendar" className="size-4 text-muted-foreground" />
            <Text className="text-sm text-muted-foreground">{dates}</Text>
          </View>
          <View className="mt-4 flex-row items-center border-t border-border pt-4">
            <View className="flex-1">
              <Text className="text-[22px] font-bold leading-7 text-card-foreground">{days.length}</Text>
              <Text className="text-xs text-muted-foreground">days</Text>
            </View>
            <View className="flex-1 border-l border-border pl-4">
              <Text className="text-[22px] font-bold leading-7 text-card-foreground">{plans}</Text>
              <Text className="text-xs text-muted-foreground">plans</Text>
            </View>
            <View className="flex-1 flex-row items-center justify-end" accessibilityLabel={`${travellers.length} travellers`}>
              {travellers.map((p, i) => (
                <View key={p} className={i ? "-ml-2 size-10 items-center justify-center rounded-full border-2 border-card bg-foreground" : "size-10 items-center justify-center rounded-full border-2 border-card bg-primary"}>
                  <Text className={i ? "text-xs font-bold text-background" : "text-xs font-bold text-primary-foreground"}>{p}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <ScrollView horizontal accessibilityRole="tablist" className="mt-5" contentContainerClassName="gap-2 px-4">
          {days.map((d) => {
            const on = d.id === open?.id
            return (
              <Pressable key={d.id} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={`${d.label}, ${d.date}${d.theme ? `, ${d.theme}` : ""}`} onPress={() => onDayChange?.(d.id)} className={on ? "h-[60px] min-w-[84px] justify-center rounded-2xl bg-foreground px-4" : "h-[60px] min-w-[84px] justify-center rounded-2xl border border-border px-4 active:bg-muted"}>
                <Text className={on ? "text-[15px] font-bold text-background" : "text-[15px] font-semibold text-foreground"}>{d.label}</Text>
                <Text className={on ? "text-xs text-background" : "text-xs text-muted-foreground"}>{d.short}</Text>
              </Pressable>
            )
          })}
        </ScrollView>

        <View className="mt-6 px-5">
          <Text accessibilityRole="header" className="text-xl font-bold text-foreground">{open?.date}</Text>
          {open?.theme ? <Text className="text-sm text-muted-foreground">{`${open.theme}, ${items.length} ${items.length === 1 ? "plan" : "plans"}`}</Text> : null}

          {items.length ? (
            <View className="mt-4">
              {items.map((it, i) => (
                <View key={it.id} className="flex-row">
                  <Text className="w-[50px] pt-2.5 text-[13px] font-bold text-foreground">{it.time}</Text>
                  <View className="w-11 items-center">
                    {i < items.length - 1 ? <View className="absolute bottom-0 top-10 w-0.5 bg-border" /> : null}
                    <View className={i === 0 ? "size-10 items-center justify-center rounded-full bg-primary" : "size-10 items-center justify-center rounded-full border border-border bg-card"}>
                      <Icon name={it.icon} className={i === 0 ? "size-[18px] text-primary-foreground" : "size-[18px] text-foreground"} />
                    </View>
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel={`${it.time}, ${it.title}, ${it.place}${it.status ? `, ${it.status}` : ""}`} onPress={() => onOpenItem?.(it.id)} className="mb-3 ml-2 flex-1 rounded-2xl border border-border bg-card p-3.5 active:opacity-80">
                    <Text className="text-[15px] font-semibold leading-5 text-card-foreground">{it.title}</Text>
                    <View className="mt-1 flex-row items-center gap-1">
                      <Icon name="pin" className="size-3.5 text-muted-foreground" />
                      <Text numberOfLines={1} className="flex-1 text-[13px] text-muted-foreground">{it.place}</Text>
                    </View>
                    {it.detail ? <Text className="mt-0.5 text-[13px] text-muted-foreground">{it.detail}</Text> : null}
                    {it.status ? (
                      <View className={it.confirmed ? "mt-2.5 flex-row items-center gap-1 self-start rounded-full border border-border bg-secondary px-2.5 py-1" : "mt-2.5 flex-row items-center gap-1 self-start rounded-full border border-dashed border-muted-foreground px-2.5 py-1"}>
                        <Icon name={it.confirmed ? "check" : "clock"} strokeWidth={2.25} className={it.confirmed ? "size-3.5 text-secondary-foreground" : "size-3.5 text-foreground"} />
                        <Text className={it.confirmed ? "text-xs font-semibold text-secondary-foreground" : "text-xs font-semibold text-foreground"}>{it.status}</Text>
                      </View>
                    ) : null}
                  </Pressable>
                </View>
              ))}
            </View>
          ) : (
            <View className="mt-4 items-center rounded-3xl border border-border px-6 py-8">
              <Icon name="calendar" className="size-7 text-muted-foreground" />
              <Text className="mt-2 text-[15px] font-semibold text-foreground">Nothing planned yet</Text>
              <Text className="mt-1 text-center text-[13px] text-muted-foreground">Add a booking or a place to visit and it will appear here.</Text>
            </View>
          )}

          {points.length > 1 ? (
            <Pressable accessibilityRole="button" accessibilityLabel={`Open the route map, ${points.length} stops${open?.distance ? `, ${open.distance}` : ""}`} onPress={onOpenMap} className="mt-3 overflow-hidden rounded-3xl border border-border bg-card active:opacity-90">
              <View className="flex-row items-center gap-3 px-4 py-3">
                <View className="flex-1">
                  <Text className="text-[15px] font-semibold text-card-foreground">Route for the day</Text>
                  <Text className="text-[13px] text-muted-foreground">{open?.distance ?? `${points.length} stops`}</Text>
                </View>
                <View className="size-9 items-center justify-center rounded-full border border-border">
                  <Icon name="arrow-up-right" className="size-[18px] text-foreground" />
                </View>
              </View>
              <View className="mx-2 mb-2 h-[160px] overflow-hidden rounded-2xl">
                <Svg viewBox="0 0 320 160" preserveAspectRatio="none" className="h-[160px] w-full">
                  <Streets />
                  <Path d={route} fill="none" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-card" />
                  <Path d={route} fill="none" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="7 6" vectorEffect="non-scaling-stroke" className="stroke-foreground" />
                </Svg>
                {points.map((p, i) => (
                  <View key={p.id} className={i === 0 ? "absolute -ml-3.5 -mt-3.5 size-7 items-center justify-center rounded-full border-2 border-card bg-primary" : "absolute -ml-3.5 -mt-3.5 size-7 items-center justify-center rounded-full border-2 border-card bg-foreground"} style={{ left: `${p.at![0] * 100}%`, top: `${p.at![1] * 100}%` }}>
                    <Text className={i === 0 ? "text-[11px] font-bold text-primary-foreground" : "text-[11px] font-bold text-background"}>{i + 1}</Text>
                  </View>
                ))}
              </View>
            </Pressable>
          ) : null}
        </View>
      </ScrollView>
    </View>
  )
}
