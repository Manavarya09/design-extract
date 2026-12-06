// designlang mobile: Boarding pass.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the route, the plane, the bar code and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, Path, Rect, Svg } from "./lib/icons"

export type BoardingPassAirport = {
  /** The three-letter code, such as "LIS". */
  code: string
  city: string
  /** Local time there. */
  time: string
}

export type BoardingPassTrip = {
  id: string
  airline: string
  flight: string
  cabin: string
  origin: BoardingPassAirport
  destination: BoardingPassAirport
  /** The words under the plane, such as "3h 40m". */
  duration: string
  /** Short, for the cards stacked behind: "Fri 18 Dec". */
  date: string
  passenger: string
  gate: string
  seat: string
  boardingTime: string
  boardingGroup: string
  /** The booking reference. The drawn bar code is made from it, the same way every time. */
  reference: string
}

export type BoardingPassProps = {
  title?: string
  /** The open trip is drawn as the pass; up to two more are stacked behind it. */
  trips?: BoardingPassTrip[]
  trip?: string
  onTripChange?: (id: string) => void
  /** A line about what happens next, such as "Boarding starts in 1h 20m". */
  status?: string
  /** The steps before the flight, in order. Those before `step` are drawn as done. */
  steps?: string[]
  step?: number
  /** Show the open pass as already in the wallet. */
  inWallet?: boolean
  onAddToWallet?: () => void
  onBack?: () => void
  onShare?: () => void
}

const TRIPS: BoardingPassTrip[] = [
  { id: "nw482", airline: "Northwind Air", flight: "NW 482", cabin: "Economy", origin: { code: "LIS", city: "Lisbon", time: "14:25" }, destination: { code: "OSL", city: "Oslo", time: "19:05" }, duration: "3h 40m", date: "Thu 14 May", passenger: "Mira Castellan", gate: "B14", seat: "23A", boardingTime: "13:45", boardingGroup: "2", reference: "K7QD2M" },
  { id: "nw219", airline: "Northwind Air", flight: "NW 219", cabin: "Economy", origin: { code: "OSL", city: "Oslo", time: "08:10" }, destination: { code: "TOS", city: "Tromso", time: "10:05" }, duration: "1h 55m", date: "Sat 16 May", passenger: "Mira Castellan", gate: "D3", seat: "7F", boardingTime: "07:35", boardingGroup: "1", reference: "P2LX8R" },
  { id: "nw483", airline: "Northwind Air", flight: "NW 483", cabin: "Economy", origin: { code: "OSL", city: "Oslo", time: "20:15" }, destination: { code: "LIS", city: "Lisbon", time: "23:00" }, duration: "3h 45m", date: "Fri 22 May", passenger: "Mira Castellan", gate: "C8", seat: "19C", boardingTime: "19:35", boardingGroup: "3", reference: "Z4HN6W" },
]

// The widths of the bar code's bars and gaps, decided by the text. A picture of a code, not one a scanner can read.
function bars(text: string) {
  let seed = 11
  for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) % 2147483647
  const out: [number, number][] = []
  let x = 0
  while (x < 236) {
    seed = (seed * 48271) % 2147483647
    const w = 1 + (seed % 4)
    out.push([x, w])
    x += w + 1 + ((seed >> 3) % 3)
  }
  return out
}

// A plane seen from above, pointing right.
const PLANE = "M2.5 10.6h6.2L13 3h2.4l-2.3 7.6h4.4l1.8-2.4h1.9l-1.1 3.8 1.1 3.8h-1.9l-1.8-2.4h-4.4L15.4 21H13l-4.3-7.6H2.5z"

function Field({ label, value, big = false, align = "left", wide = false }: { label: string; value: string; big?: boolean; align?: "left" | "right"; wide?: boolean }) {
  return (
    <View className={align === "right" ? "flex-1 items-end" : wide ? "flex-[1.6]" : "flex-1"}>
      <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-muted-foreground">{label}</Text>
      <Text numberOfLines={1} className={big ? "mt-0.5 text-[26px] font-bold leading-8 tracking-tight text-card-foreground" : "mt-1 text-base font-semibold leading-6 text-card-foreground"}>{value}</Text>
    </View>
  )
}

export function BoardingPass({ title = "Boarding pass", trips = TRIPS, trip, onTripChange, status = "Boarding starts in 1h 20m", steps = ["Check in", "Bag drop", "Security", "Gate"], step = 2, inWallet = false, onAddToWallet, onBack, onShare }: BoardingPassProps) {
  const open = trips.find((t) => t.id === trip) ?? trips[0]
  const behind = trips.filter((t) => t !== open).slice(0, 2)
  const code = React.useMemo(() => (open ? bars(open.reference) : []), [open?.reference])
  if (!open) return <View className="flex-1 bg-background" />

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <Text accessibilityRole="header" className="flex-1 text-center text-[17px] font-semibold text-foreground">{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Share the pass" onPress={onShare} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="share" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-4 pt-1">
        {/* The other trips, stacked behind the pass: press one to bring it forward. */}
        {[...behind].reverse().map((t, i, list) => {
          const depth = list.length - i
          return (
            <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`Show the pass for ${t.date}, ${t.origin.city} to ${t.destination.city}`} onPress={() => onTripChange?.(t.id)} className="-mb-5 h-[54px] flex-row items-start justify-between rounded-t-3xl border border-border bg-card px-5 pt-2.5 active:opacity-80" style={{ marginLeft: depth * 14, marginRight: depth * 14 }}>
              <Text className="text-[13px] font-semibold text-card-foreground">{t.origin.code} to {t.destination.code}</Text>
              <Text className="text-[13px] text-muted-foreground">{t.date}</Text>
            </Pressable>
          )
        })}

        <View className="rounded-3xl bg-card shadow-xl">
          <View className="rounded-t-3xl bg-primary px-5 pb-4 pt-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-primary-foreground">{open.airline}</Text>
              <View className="rounded-full border border-primary-foreground px-2.5 py-0.5">
                <Text className="text-xs font-bold text-primary-foreground">{open.flight}</Text>
              </View>
            </View>
            <View className="mt-4 flex-row items-end">
              <View>
                <Text className="text-[48px] font-bold leading-[52px] tracking-tighter text-primary-foreground">{open.origin.code}</Text>
              </View>
              <View className="flex-1 items-center px-2 pb-2" accessibilityRole="image" accessibilityLabel={`${open.duration} flight`}>
                <Svg viewBox="0 0 120 34" fill="none" className="h-[34px] w-full">
                  <Path d="M4 30Q60 -6 116 30" strokeWidth={1.5} strokeDasharray="3 4" strokeLinecap="round" className="stroke-primary-foreground" />
                  <Rect x={0} y={27} width={8} height={8} rx={4} className="fill-primary-foreground" />
                  <Rect x={112} y={27} width={8} height={8} rx={4} className="fill-primary-foreground" />
                  <Path d={PLANE} transform="translate(48 -1) scale(1)" className="fill-primary-foreground" />
                </Svg>
                <Text className="text-xs font-semibold text-primary-foreground">{open.duration}</Text>
              </View>
              <View className="items-end">
                <Text className="text-[48px] font-bold leading-[52px] tracking-tighter text-primary-foreground">{open.destination.code}</Text>
              </View>
            </View>
            <View className="mt-1 flex-row justify-between">
              <Text className="text-[13px] text-primary-foreground">{open.origin.city}, {open.origin.time}</Text>
              <Text className="text-[13px] text-primary-foreground">{open.destination.city}, {open.destination.time}</Text>
            </View>
          </View>

          <View className="flex-row items-center" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View className="-ml-3 size-6 rounded-full bg-background" />
            <View className="mx-2 flex-1 border-t-2 border-dashed border-border" />
            <View className="-mr-3 size-6 rounded-full bg-background" />
          </View>

          <View className="gap-3 px-5 pb-4 pt-1">
            <View className="flex-row gap-3">
              <Field label="Passenger" value={open.passenger} />
              <Field label="Seat" value={open.seat} big align="right" />
            </View>
            <View className="flex-row gap-3">
              <Field label="Date" value={open.date} wide />
              <Field label="Gate" value={open.gate} />
              <Field label="Boards" value={open.boardingTime} />
              <Field label="Group" value={open.boardingGroup} align="right" />
            </View>
            <View className="mt-1 rounded-2xl bg-background px-4 pb-2 pt-2.5" accessibilityRole="image" accessibilityLabel={`Bar code for booking ${open.reference}`}>
              <Svg viewBox="0 0 236 44" preserveAspectRatio="none" className="h-9 w-full">
                {code.map(([x, w]) => (
                  <Rect key={x} x={x} y={0} width={w} height={44} className="fill-foreground" />
                ))}
              </Svg>
              <Text className="mt-1.5 text-center text-xs font-semibold tracking-[4px] text-foreground">{open.reference}</Text>
            </View>
          </View>
        </View>

        {steps.length ? (
          <View className="mt-3 rounded-3xl border border-border px-5 py-3.5">
            <View className="flex-row items-center gap-2">
              <Icon name="clock" className="size-[18px] text-primary" />
              <Text accessibilityLiveRegion="polite" className="flex-1 text-[15px] font-semibold text-foreground">{status}</Text>
            </View>
            <View className="mt-3 flex-row items-center" accessibilityRole="progressbar" accessibilityLabel="Before the flight" accessibilityValue={{ min: 0, max: steps.length, now: step, text: `${step} of ${steps.length} done${steps[step] ? `, next ${steps[step]}` : ""}` }}>
              {steps.map((s, i) => (
                <React.Fragment key={s}>
                  {i > 0 ? <View className={i <= step ? "h-0.5 flex-1 bg-foreground" : "h-0.5 flex-1 bg-border"} /> : null}
                  <View className={i < step ? "size-3 rounded-full bg-foreground" : i === step ? "size-3 rounded-full border-2 border-foreground bg-background" : "size-3 rounded-full bg-border"} />
                </React.Fragment>
              ))}
            </View>
            <View className="mt-2 flex-row justify-between">
              {steps.map((s, i) => (
                <Text key={s} className={i === step ? "text-xs font-bold text-foreground" : "text-xs font-medium text-muted-foreground"}>{s}</Text>
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View className="flex-row gap-3 px-5 pb-2 pt-1">
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: inWallet }} disabled={inWallet} onPress={onAddToWallet} className="h-14 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-foreground active:opacity-80 disabled:opacity-60">
          <Icon name={inWallet ? "check" : "wallet"} strokeWidth={2} className="size-5 text-background" />
          <Text className="text-base font-semibold text-background">{inWallet ? "In your wallet" : "Add to wallet"}</Text>
        </Pressable>
      </View>
    </View>
  )
}
