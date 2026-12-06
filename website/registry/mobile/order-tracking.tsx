// designlang mobile: Order tracking.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the map and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type OrderTrackingStep = {
  title: string
  /** A line under the title, such as who has the order. */
  detail?: string
  /** When it happened, or when it is expected. */
  time?: string
}

export type OrderTrackingLine = { name: string; quantity: number; price: string }

export type OrderTrackingProps = {
  orderNumber?: string
  /** Where the order comes from. */
  shop?: string
  /** The large words on the arrival card, such as "12 min". */
  eta?: string
  etaLabel?: string
  /** The clock time under the estimate. */
  etaTime?: string
  /** How far the courier is, shown on the map. */
  distance?: string
  /** How far along the drawn route the courier is, from 0 to 1. */
  progress?: number
  steps?: OrderTrackingStep[]
  /** The step in progress, counted from 0. Steps before it are done. */
  currentStep?: number
  courierName?: string
  courierDetail?: string
  lines?: OrderTrackingLine[]
  total?: string
  /** A short message above the courier, such as "Message sent". */
  notice?: string
  onBack?: () => void
  onRefresh?: () => void
  onCall?: () => void
  onMessage?: () => void
}

// The route on the drawn map, along its streets, on a 332 by 200 grid.
const ROUTE: [number, number][] = [[70, 178], [70, 124], [170, 124], [170, 54], [292, 54]]

const line = (points: [number, number][]) => points.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ")

// The point a share of the way along the route, and the route on each side of it.
function split(points: [number, number][], share: number) {
  const lengths = points.slice(1).map(([x, y], i) => Math.hypot(x - points[i][0], y - points[i][1]))
  let left = Math.min(1, Math.max(0, share)) * lengths.reduce((a, b) => a + b, 0)
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const t = lengths[i] ? left / lengths[i] : 0
      const at: [number, number] = [points[i][0] + (points[i + 1][0] - points[i][0]) * t, points[i][1] + (points[i + 1][1] - points[i][1]) * t]
      return { at, behind: [...points.slice(0, i + 1), at], ahead: [at, ...points.slice(i + 1)] }
    }
    left -= lengths[i]
  }
  const end = points[points.length - 1]
  return { at: end, behind: points, ahead: [end] }
}

function RouteMap({ progress }: { progress: number }) {
  const { at, behind, ahead } = split(ROUTE, progress)
  const end = ROUTE[ROUTE.length - 1]
  return (
    <Svg viewBox="0 0 332 200" preserveAspectRatio="xMidYMid slice" className="h-[200px] w-full">
      <Rect x="0" y="0" width="332" height="200" className="fill-muted" />
      {/* Water, a park and a few buildings between the streets. */}
      <Path d="M0 0h52v34c-14 8-34 10-52 6z" opacity="0.1" className="fill-primary" />
      <Rect x="186" y="70" width="60" height="38" rx="10" opacity="0.18" className="fill-primary" />
      <Rect x="86" y="70" width="30" height="38" rx="6" className="fill-border" />
      <Rect x="122" y="70" width="32" height="18" rx="6" className="fill-border" />
      <Rect x="86" y="140" width="68" height="26" rx="6" className="fill-border" />
      <Rect x="186" y="140" width="26" height="44" rx="6" className="fill-border" />
      <Rect x="218" y="140" width="28" height="22" rx="6" className="fill-border" />
      <Rect x="278" y="70" width="40" height="38" rx="6" className="fill-border" />
      <Rect x="12" y="70" width="42" height="38" rx="6" className="fill-border" />
      <Rect x="86" y="10" width="68" height="28" rx="6" className="fill-border" />
      <Rect x="186" y="10" width="60" height="28" rx="6" className="fill-border" />
      {/* Streets. */}
      <Path d="M0 54h332M0 124h332M70 0v200M170 0v200M262 0v200" fill="none" strokeWidth="12" className="stroke-background" />
      {/* The route: solid where the courier has been, dotted ahead. */}
      {ahead.length > 1 ? <Path d={line(ahead)} fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 9" className="stroke-primary" /> : null}
      <Path d={line(behind)} fill="none" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" className="stroke-primary" />
      <Circle cx={ROUTE[0][0]} cy={ROUTE[0][1]} r="5" strokeWidth="3" className="fill-background stroke-primary" />
      {/* Your address. */}
      <Circle cx={end[0]} cy={end[1]} r="11" className="fill-foreground" />
      <Circle cx={end[0]} cy={end[1]} r="4" className="fill-background" />
      {/* The courier. */}
      <Circle cx={at[0]} cy={at[1]} r="17" opacity="0.2" className="fill-primary" />
      <Circle cx={at[0]} cy={at[1]} r="9" strokeWidth="3" className="fill-primary stroke-background" />
    </Svg>
  )
}

const initials = (name: string) => name.split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase()

export function OrderTracking({
  orderNumber = "4821",
  shop = "Juniper Kitchen",
  eta = "12 min",
  etaLabel = "Arriving in",
  etaTime = "Around 7:42 pm",
  distance = "1.2 km away",
  progress = 0.45,
  steps = [
    { title: "Order confirmed", detail: "Juniper Kitchen has your order", time: "7:08 pm" },
    { title: "Being prepared", detail: "Packed and sealed", time: "7:21 pm" },
    { title: "On the way", detail: "Dario is cycling to you", time: "7:30 pm" },
    { title: "Delivered", detail: "Handed to you at the door", time: "7:42 pm" },
  ],
  currentStep = 2,
  courierName = "Dario Venn",
  courierDetail = "Your courier, on a bike",
  lines = [
    { name: "Roast squash bowl", quantity: 1, price: "$14.50" },
    { name: "Flatbread with herbs", quantity: 2, price: "$11.00" },
    { name: "Lemon soda", quantity: 1, price: "$4.00" },
  ],
  total = "$32.45",
  notice,
  onBack,
  onRefresh,
  onCall,
  onMessage,
}: OrderTrackingProps) {
  const [open, setOpen] = React.useState(false)
  const count = lines.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <View className="flex-1 bg-background">
      <View className="h-14 flex-row items-center justify-between px-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <View className="items-center">
          <Text accessibilityRole="header" className="text-[17px] font-semibold text-foreground">Order {orderNumber}</Text>
          <Text className="text-[13px] text-muted-foreground">{shop}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Refresh the status" onPress={onRefresh} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="repeat" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-1">
        <View accessibilityRole="image" accessibilityLabel={`Map of the route. The courier is ${distance}.`} className="overflow-hidden rounded-3xl border border-border bg-muted">
          <RouteMap progress={progress} />
          <View className="absolute left-3 flex-row items-center gap-1.5 rounded-full bg-background px-3 py-1.5" style={{ top: 12 }}>
            <Icon name="pin" className="size-4 text-primary" />
            <Text className="text-[13px] font-semibold text-foreground">{distance}</Text>
          </View>
        </View>

        {/* The arrival card sits over the bottom edge of the map. */}
        <View className="mx-3 -mt-9 rounded-3xl border border-border bg-card p-5">
          <View className="flex-row items-end justify-between">
            <View>
              <Text className="text-[13px] font-medium text-muted-foreground">{etaLabel}</Text>
              <Text accessibilityLiveRegion="polite" className="mt-0.5 text-[34px] font-bold leading-10 text-foreground">{eta}</Text>
            </View>
            <View className="flex-row items-center gap-1.5 pb-1.5">
              <Icon name="clock" className="size-4 text-muted-foreground" />
              <Text className="text-sm text-muted-foreground">{etaTime}</Text>
            </View>
          </View>
          <View accessibilityRole="progressbar" accessibilityLabel="Delivery progress" accessibilityValue={{ min: 0, max: steps.length, now: Math.min(steps.length, currentStep + 1) }} className="mt-4 flex-row gap-1.5">
            {steps.map((step, i) => (
              <View key={step.title} className={i <= currentStep ? "h-1.5 flex-1 rounded-full bg-primary" : "h-1.5 flex-1 rounded-full bg-border"} />
            ))}
          </View>
        </View>

        <View className="mt-7 px-1">
          {steps.map((step, i) => {
            const state = i < currentStep ? "done" : i === currentStep ? "now" : "next"
            const final = i === steps.length - 1
            return (
              <View key={step.title} accessible accessibilityLabel={`${step.title}, ${state === "done" ? "done" : state === "now" ? "in progress" : "not yet"}${step.time ? `, ${step.time}` : ""}`} className="flex-row gap-4">
                <View className="w-7 items-center">
                  {state === "done" ? (
                    <View className="size-7 items-center justify-center rounded-full bg-primary">
                      <Icon name="check" strokeWidth={2.5} className="size-4 text-primary-foreground" />
                    </View>
                  ) : state === "now" ? (
                    <View className="size-7 items-center justify-center rounded-full border-2 border-primary bg-background">
                      <View className="size-3 rounded-full bg-primary" />
                    </View>
                  ) : (
                    <View className="size-7 rounded-full border-2 border-border bg-background" />
                  )}
                  {final ? null : <View className={state === "done" ? "my-1 w-0.5 flex-1 rounded-full bg-primary" : "my-1 w-0.5 flex-1 rounded-full bg-border"} />}
                </View>
                <View className={final ? "flex-1" : "flex-1 pb-6"}>
                  <Text className={state === "next" ? "text-base font-medium leading-7 text-muted-foreground" : "text-base font-semibold leading-7 text-foreground"}>{step.title}</Text>
                  {step.detail ? <Text className="text-sm leading-5 text-muted-foreground">{step.detail}</Text> : null}
                </View>
                {step.time ? <Text className="text-[13px] leading-7 text-muted-foreground">{state === "next" ? `About ${step.time}` : step.time}</Text> : null}
              </View>
            )
          })}
        </View>

        <View className="mt-7 rounded-3xl border border-border bg-card">
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} className="min-h-[68px] flex-row items-center gap-3 rounded-3xl px-5 active:opacity-70">
            <View className="size-10 items-center justify-center rounded-full bg-muted">
              <Icon name="bag" className="size-5 text-foreground" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold text-foreground">Order summary</Text>
              <Text className="text-sm text-muted-foreground">{count} {count === 1 ? "item" : "items"}, {total}</Text>
            </View>
            <Icon name={open ? "chevron-up" : "chevron-down"} className="size-5 text-muted-foreground" />
          </Pressable>
          {open ? (
            <View className="border-t border-border px-5 pb-5 pt-4">
              {lines.map((item) => (
                <View key={item.name} className="flex-row items-center gap-3 py-1.5">
                  <View className="size-7 items-center justify-center rounded-lg bg-muted">
                    <Text className="text-[13px] font-semibold text-foreground">{item.quantity}</Text>
                  </View>
                  <Text numberOfLines={1} className="flex-1 text-[15px] text-foreground">{item.name}</Text>
                  <Text className="text-[15px] text-muted-foreground">{item.price}</Text>
                </View>
              ))}
              <View className="mt-3 flex-row items-center justify-between border-t border-border pt-3">
                <Text className="text-[15px] font-semibold text-foreground">Total, with delivery</Text>
                <Text className="text-[15px] font-semibold text-foreground">{total}</Text>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>

      <View className="border-t border-border bg-background px-5 pb-3 pt-3">
        {notice ? (
          <View accessibilityLiveRegion="polite" className="mb-3 flex-row items-center gap-2 rounded-2xl bg-muted px-4 py-2.5">
            <Icon name="check" className="size-4 text-foreground" />
            <Text className="flex-1 text-sm leading-5 text-foreground">{notice}</Text>
          </View>
        ) : null}
        <View className="flex-row items-center gap-3">
          <View className="size-12 items-center justify-center rounded-full bg-secondary">
            <Text className="text-base font-semibold text-secondary-foreground">{initials(courierName)}</Text>
          </View>
          <View className="flex-1">
            <Text numberOfLines={1} className="text-base font-semibold text-foreground">{courierName}</Text>
            <Text numberOfLines={1} className="text-sm text-muted-foreground">{courierDetail}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={`Call ${courierName}`} onPress={onCall} className="size-12 items-center justify-center rounded-full border border-border bg-card active:bg-muted">
            <Icon name="phone" className="size-5 text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`Message ${courierName}`} onPress={onMessage} className="size-12 items-center justify-center rounded-full bg-primary active:opacity-80">
            <Icon name="chat" className="size-5 text-primary-foreground" />
          </Pressable>
        </View>
      </View>
    </View>
  )
}
