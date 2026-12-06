// designlang mobile: Boarding pass.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the code, the plane and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"

export type BoardingPassAirport = {
  /** The three-letter code, such as "LIS". */
  code: string
  city: string
  /** Local time there. */
  time: string
}

export type BoardingPassProps = {
  airline?: string
  flight?: string
  cabin?: string
  origin?: BoardingPassAirport
  destination?: BoardingPassAirport
  /** The words under the plane, such as "3h 40m, direct". */
  duration?: string
  date?: string
  passenger?: string
  gate?: string
  seat?: string
  boardingTime?: string
  boardingGroup?: string
  /** The booking reference. The drawn code is made from this, the same way every time. */
  reference?: string
  /** A line beside the code, such as when the gate closes. */
  note?: string
  /** Show the pass as already in the wallet. */
  inWallet?: boolean
  onAddToWallet?: () => void
  onBack?: () => void
  onShare?: () => void
}

const SIZE = 21

// The dark squares of the code: three corner marks, and the rest decided by
// the text. A picture of a code, not one a scanner can read.
function squares(text: string) {
  let seed = 7
  for (let i = 0; i < text.length; i++) seed = (seed * 31 + text.charCodeAt(i)) % 2147483647
  const corner = (x: number, y: number) => {
    const edge = Math.max(Math.abs(x - 3), Math.abs(y - 3))
    return edge > 3 ? null : edge !== 2
  }
  const dark: [number, number][] = []
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      seed = (seed * 48271) % 2147483647
      const near = (x < 8 && y < 8) || (x > SIZE - 9 && y < 8) || (x < 8 && y > SIZE - 9)
      const mark = corner(x, y) ?? corner(x - (SIZE - 7), y) ?? corner(x, y - (SIZE - 7))
      if (near ? mark === true : seed % 100 < 46) dark.push([x, y])
    }
  }
  return dark
}

function Code({ text }: { text: string }) {
  const dark = React.useMemo(() => squares(text), [text])
  return (
    <Svg viewBox={`0 0 ${SIZE} ${SIZE}`} className="size-[112px]">
      <Path d={dark.map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("")} className="fill-foreground" />
    </Svg>
  )
}

function Dashes({ count }: { count: number }) {
  return (
    <View className="flex-1 flex-row items-center gap-1">
      {Array.from({ length: count }, (_, i) => (
        <View key={i} className="h-0.5 flex-1 rounded-full bg-border" />
      ))}
    </View>
  )
}

function Field({ label, value, wide = false, right = false }: { label: string; value: string; wide?: boolean; right?: boolean }) {
  return (
    <View className={wide ? "flex-1" : right ? "" : "flex-1"}>
      <Text className={right ? "text-right text-xs font-medium text-muted-foreground" : "text-xs font-medium text-muted-foreground"}>{label}</Text>
      <Text numberOfLines={1} className={right ? "mt-1 text-right text-[17px] font-semibold text-foreground" : "mt-1 text-[17px] font-semibold text-foreground"}>{value}</Text>
    </View>
  )
}

export function BoardingPass({
  airline = "Northwind Air",
  flight = "NW 482",
  cabin = "Economy",
  origin = { code: "LIS", city: "Lisbon", time: "14:25" },
  destination = { code: "OSL", city: "Oslo", time: "19:05" },
  duration = "3h 40m, direct",
  date = "Thu 14 May",
  passenger = "Mira Castellan",
  gate = "B14",
  seat = "23A",
  boardingTime = "13:45",
  boardingGroup = "2",
  reference = "K7QD2M",
  note = "The gate closes 15 minutes before departure.",
  inWallet = false,
  onAddToWallet,
  onBack,
  onShare,
}: BoardingPassProps) {
  return (
    <View className="flex-1 bg-background">
      <View className="h-14 flex-row items-center justify-between px-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <Text accessibilityRole="header" className="text-[17px] font-semibold text-foreground">Boarding pass</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Share the pass" onPress={onShare} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="share" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-2">
        <View className="rounded-3xl border border-border bg-card">
          <View className="p-5">
            <View className="flex-row items-center gap-3">
              <View className="size-10 items-center justify-center rounded-full bg-primary">
                <Icon name="compass" className="size-5 text-primary-foreground" />
              </View>
              <View className="flex-1">
                <Text numberOfLines={1} className="text-base font-semibold text-foreground">{airline}</Text>
                <Text className="text-[13px] text-muted-foreground">{cabin}</Text>
              </View>
              <View className="rounded-full border border-border bg-background px-3 py-1.5">
                <Text className="text-[13px] font-semibold text-foreground">{flight}</Text>
              </View>
            </View>

            <View accessible accessibilityLabel={`${origin.city} ${origin.code} at ${origin.time}, going to ${destination.city} ${destination.code} at ${destination.time}. ${duration}.`} className="mt-6">
              <View className="flex-row items-center gap-3">
                <Text className="text-[40px] font-bold leading-[44px] text-foreground">{origin.code}</Text>
                <Dashes count={5} />
                <Svg viewBox="0 1.5 24 24" className="size-7">
                  <Path d="M3 10.5h1.8l1.700 1.5h4L8 5h2.200l5 7h4.300a1.500 1.500 0 0 1 0 3h-4.300l-5 7H8l2.500-7h-4l-1.700 1.500H3l1-3z" className="fill-primary" />
                </Svg>
                <Dashes count={5} />
                <Text className="text-[40px] font-bold leading-[44px] text-foreground">{destination.code}</Text>
              </View>
              <View className="mt-1 flex-row items-start justify-between">
                <View>
                  <Text className="text-sm text-muted-foreground">{origin.city}</Text>
                  <Text className="mt-0.5 text-[17px] font-semibold text-foreground">{origin.time}</Text>
                </View>
                <Text className="pt-0.5 text-[13px] text-muted-foreground">{duration}</Text>
                <View className="items-end">
                  <Text className="text-sm text-muted-foreground">{destination.city}</Text>
                  <Text className="mt-0.5 text-[17px] font-semibold text-foreground">{destination.time}</Text>
                </View>
              </View>
            </View>

            <View className="mt-5 h-px bg-border" />

            <View className="mt-5 flex-row gap-4">
              <Field wide label="Passenger" value={passenger} />
              <Field right label="Date" value={date} />
            </View>
            <View className="mt-5 flex-row gap-3 rounded-2xl border border-border bg-background px-4 py-3.5">
              <Field label="Boarding" value={boardingTime} />
              <Field label="Gate" value={gate} />
              <Field label="Seat" value={seat} />
              <Field label="Group" value={boardingGroup} />
            </View>
          </View>

          {/* The tear line: a notch cut into each side, and dashes between. */}
          <View className="h-7 flex-row items-center px-5">
            <View className="absolute size-7 rounded-full border border-border bg-background" style={{ left: -15 }} />
            <View className="absolute h-8 w-4 bg-background" style={{ left: -17 }} />
            <Dashes count={26} />
            <View className="absolute size-7 rounded-full border border-border bg-background" style={{ right: -15 }} />
            <View className="absolute h-8 w-4 bg-background" style={{ right: -17 }} />
          </View>

          <View className="flex-row items-center gap-5 p-5">
            <View accessibilityRole="image" accessibilityLabel={`Boarding code for booking ${reference}`} className="rounded-2xl border border-border bg-background p-2.5">
              <Code text={reference} />
            </View>
            <View className="flex-1">
              <Text className="text-xs font-medium text-muted-foreground">Booking reference</Text>
              <Text className="mt-1 text-[22px] font-bold tracking-widest text-foreground">{reference}</Text>
              <Text className="mt-2 text-[13px] leading-[18px] text-muted-foreground">{note}</Text>
            </View>
          </View>
        </View>

      </ScrollView>

      <View className="px-5 pb-3 pt-2">
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: inWallet }} disabled={inWallet} onPress={onAddToWallet} className={inWallet ? "h-[54px] flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-muted" : "h-[54px] flex-row items-center justify-center gap-2 rounded-2xl bg-primary active:opacity-80"}>
          <Icon name={inWallet ? "check" : "wallet"} className={inWallet ? "size-5 text-foreground" : "size-5 text-primary-foreground"} />
          <Text accessibilityLiveRegion="polite" className={inWallet ? "text-base font-semibold text-foreground" : "text-base font-semibold text-primary-foreground"}>{inWallet ? "In your wallet" : "Add to wallet"}</Text>
        </Pressable>
      </View>
    </View>
  )
}
