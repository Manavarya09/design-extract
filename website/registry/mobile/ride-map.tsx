// designlang mobile: Ride map.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the drawn map and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type RideDriver = {
  name: string
  rating: number
  /** Colour, make and model: "Grey Toyota Prius". */
  car: string
  plate: string
  /** How many trips they have driven, shown beside the rating. */
  trips?: number
}

export type RideStop = {
  label: string
  /** The time, planned or done: "9:42 pm". */
  time: string
}

export type RideMapProps = {
  driver?: RideDriver
  /** Minutes until the car reaches you. */
  minutes?: number
  /** Where you are picked up, shown at the top of the map. */
  pickup?: string
  /** How far the car is, in words: "1.2 km away". */
  distance?: string
  /** How far along its way to you the car is, 0 to 1. */
  progress?: number
  /** Accepted, pickup and drop-off, in that order. */
  stops?: [RideStop, RideStop, RideStop]
  /** True once the trip is shared with someone. */
  shared?: boolean
  onBack?: () => void
  onSafety?: () => void
  onCall?: () => void
  onMessage?: () => void
  onShare?: () => void
}

const DRIVER: RideDriver = { name: "Dario Kemp", rating: 4.92, car: "Grey Toyota Prius", plate: "KX 48 RTN", trips: 2814 }

const STOPS: [RideStop, RideStop, RideStop] = [
  { label: "Accepted", time: "9:37 pm" },
  { label: "Pickup", time: "9:42 pm" },
  { label: "Kessler Station", time: "10:05 pm" },
]

// The car's way to you through the streets, in map points.
const ROUTE: [number, number][] = [[344, 74], [290, 74], [290, 156], [206, 156], [206, 238], [122, 238], [122, 300]]
const PIN: [number, number] = [122, 300]

const line = (pts: [number, number][]) => pts.map((p, i) => `${i ? "L" : "M"}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("")

// Where the car is after `share` of the route, and the part still to drive.
function split(pts: [number, number][], share: number) {
  const lengths = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]))
  let left = Math.min(Math.max(share, 0), 1) * lengths.reduce((a, b) => a + b, 0)
  for (let i = 0; i < lengths.length; i++) {
    if (left <= lengths[i]) {
      const t = lengths[i] ? left / lengths[i] : 0
      const at: [number, number] = [pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t]
      return { at, ahead: [at, ...pts.slice(i + 1)] }
    }
    left -= lengths[i]
  }
  const end = pts[pts.length - 1]
  return { at: end, ahead: [end] }
}

function CityMap({ progress }: { progress: number }) {
  const { at, ahead } = split(ROUTE, progress)
  return (
    <Svg viewBox="0 0 372 440" preserveAspectRatio="xMidYMin slice" className="h-[440px] w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x="0" y="0" width="372" height="440" className="fill-muted" />
      {/* The river and its far bank, a park and a square. */}
      <Path d="M-10 352C40 338 78 352 112 382S176 430 230 452L-10 452Z" opacity="0.09" className="fill-foreground" />
      <Path d="M-10 366C38 354 72 366 104 394S170 440 214 456" fill="none" strokeWidth="1.5" opacity="0.25" className="stroke-foreground" />
      <Rect x="222" y="172" width="58" height="56" rx="10" opacity="0.16" className="fill-primary" />
      <Circle cx="251" cy="200" r="9" opacity="0.22" className="fill-primary" />
      <Circle cx="236" cy="186" r="5" opacity="0.22" className="fill-primary" />
      <Circle cx="266" cy="214" r="6" opacity="0.22" className="fill-primary" />
      {/* Buildings: a few footprints in each block. */}
      {[
        [10, 10, 22, 26], [36, 12, 30, 18], [138, 10, 26, 28], [168, 14, 26, 22], [220, 10, 54, 22], [304, 10, 24, 24], [332, 12, 34, 18],
        [10, 92, 34, 22], [10, 118, 18, 22], [138, 90, 54, 20], [138, 114, 24, 26], [304, 92, 28, 26], [336, 92, 30, 52],
        [10, 174, 26, 46], [40, 174, 26, 20], [138, 174, 26, 18], [138, 196, 52, 24], [304, 174, 62, 22], [304, 200, 30, 22],
        [10, 256, 52, 22], [40, 282, 26, 14], [138, 256, 26, 30], [168, 256, 22, 18], [222, 256, 32, 26], [258, 256, 22, 38], [304, 256, 58, 20],
        [138, 318, 52, 22], [222, 318, 58, 26], [304, 318, 30, 34], [338, 318, 28, 22], [222, 360, 38, 22], [304, 372, 50, 22],
      ].map(([x, y, w, h], i) => (
        <Rect key={i} x={x} y={y} width={w} height={h} rx="3" className="fill-border" />
      ))}
      {/* Streets: a grid, a long avenue across it, and the boulevard by the river. */}
      <Path d="M0 74H372M0 156H372M0 238H372M0 300H372M84 0V440M122 0V440M206 0V440M290 0V440" fill="none" strokeWidth="9" className="stroke-background" />
      <Path d="M-10 410L380 40" fill="none" strokeWidth="15" className="stroke-background" />
      <Path d="M-10 336C60 320 110 336 150 360S240 400 380 384" fill="none" strokeWidth="13" className="stroke-background" />
      {/* The way to you, with a pale casing. */}
      {ahead.length > 1 ? (
        <>
          <Path d={line(ahead)} fill="none" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round" className="stroke-background" />
          <Path d={line(ahead)} fill="none" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" className="stroke-foreground" />
        </>
      ) : null}
      {/* The pickup pin. */}
      <Circle cx={PIN[0]} cy={PIN[1]} r="22" opacity="0.18" className="fill-primary" />
      <Path d={`M${PIN[0]} ${PIN[1]}c-3-7-13-12-13-22a13 13 0 0 1 26 0c0 10-10 15-13 22z`} strokeWidth="2.5" className="fill-primary stroke-background" />
      <Circle cx={PIN[0]} cy={PIN[1] - 22} r="4.5" className="fill-background" />
      {/* The car, seen from above. */}
      <Circle cx={at[0]} cy={at[1]} r="24" opacity="0.12" className="fill-foreground" />
      <Circle cx={at[0]} cy={at[1]} r="15" strokeWidth="3" className="fill-foreground stroke-background" />
      <Rect x={at[0] - 5} y={at[1] - 8} width="10" height="16" rx="3.5" className="fill-background" />
      <Rect x={at[0] - 3.5} y={at[1] - 4.5} width="7" height="4" rx="1.5" className="fill-foreground" />
    </Svg>
  )
}

const initialsOf = (name: string) => name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()

export function RideMap({
  driver = DRIVER,
  minutes = 4,
  pickup = "48 Harlow Street",
  distance = "1.2 km away",
  progress = 0.32,
  stops = STOPS,
  shared = false,
  onBack,
  onSafety,
  onCall,
  onMessage,
  onShare,
}: RideMapProps) {
  const here = progress >= 1
  const first = driver.name.split(" ")[0]
  // The line below runs from accepted to drop-off; pickup sits in the middle.
  const done = Math.min(Math.max(progress, 0), 1) * 0.5
  const actions = [
    { id: "call", label: "Call", icon: "phone" as const, press: onCall, a11y: `Call ${first}` },
    { id: "message", label: "Message", icon: "chat" as const, press: onMessage, a11y: `Message ${first}` },
    { id: "share", label: shared ? "Shared" : "Share trip", icon: shared ? ("check" as const) : ("share" as const), press: onShare, a11y: shared ? "Trip shared. Share again" : "Share your trip" },
  ]

  return (
    <View className="flex-1 bg-background">
      <View className="flex-1 overflow-hidden bg-muted" accessibilityRole="image" accessibilityLabel={here ? `Map. ${first} is at the pickup point.` : `Map. ${first} is ${distance}, driving to the pickup pin at ${pickup}.`}>
        <View className="absolute inset-x-0 top-0">
          <CityMap progress={progress} />
        </View>
        <View className="flex-row items-center gap-2 px-4 pt-2">
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full border border-border bg-background shadow-sm active:bg-muted">
            <Icon name="arrow-left" className="size-5 text-foreground" />
          </Pressable>
          <View className="h-11 flex-1 flex-row items-center gap-2 rounded-full border border-border bg-background px-4 shadow-sm">
            <View className="size-2 rounded-full bg-primary" />
            <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-foreground">{pickup}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Safety" onPress={onSafety} className="size-11 items-center justify-center rounded-full border border-border bg-background shadow-sm active:bg-muted">
            <Icon name="shield" className="size-5 text-foreground" />
          </Pressable>
        </View>
        <View className="absolute rounded-full bg-foreground px-3 py-1.5" style={{ left: `${(PIN[0] / 372) * 100}%`, top: PIN[1] - 82, marginLeft: -52, width: 104 }}>
          <Text numberOfLines={1} className="text-center text-xs font-bold text-background">{here ? "Car is here" : "Meet here"}</Text>
        </View>
      </View>

      <View className="-mt-7 rounded-t-3xl border-t border-border bg-card px-5 pb-3 pt-2 shadow-2xl">
        <View className="h-1 w-10 self-center rounded-full bg-border" />

        <View className="mt-3 flex-row items-end justify-between">
          <View>
            <Text className="text-[13px] font-medium text-muted-foreground">{here ? `${first} is outside` : "Arriving in"}</Text>
            <Text accessibilityRole="header" className="text-[48px] font-bold leading-[52px] tracking-tighter text-card-foreground">
              {here ? "Now" : minutes}
              {here ? null : <Text className="text-[22px] font-semibold tracking-tight text-muted-foreground"> min</Text>}
            </Text>
          </View>
          <View className="items-end pb-1.5">
            <Text className="text-[15px] font-semibold text-card-foreground">Pickup {stops[1].time}</Text>
            <Text className="text-[13px] text-muted-foreground">{here ? pickup : distance}</Text>
          </View>
        </View>

        <View accessibilityRole="progressbar" accessibilityLabel="Trip" accessibilityValue={{ text: here ? "At the pickup point" : `On the way to the pickup point, ${minutes} minutes away` }} className="mt-4">
          <View className="h-3 justify-center">
            <View className="h-1 rounded-full bg-muted" />
            <View className="absolute left-0 h-1 rounded-full bg-primary" style={{ width: `${done * 100}%` }} />
            {[0, 0.5, 1].map((x) => (
              <View key={x} className={done >= x ? "absolute size-3 rounded-full border-2 border-card bg-primary" : "absolute size-3 rounded-full border-2 border-card bg-border"} style={{ left: `${x * 100}%`, marginLeft: x === 0 ? 0 : x === 1 ? -12 : -6 }} />
            ))}
          </View>
          <View className="mt-1.5 flex-row">
            {stops.map((s, i) => (
              <View key={s.label} className={i === 0 ? "flex-1 items-start" : i === 1 ? "flex-1 items-center" : "flex-1 items-end"}>
                <Text numberOfLines={1} className={i === 1 ? "text-xs font-semibold text-card-foreground" : "text-xs font-medium text-muted-foreground"}>{s.label}</Text>
                <Text className="text-[11px] text-muted-foreground">{s.time}</Text>
              </View>
            ))}
          </View>
        </View>

        <View className="mt-4 flex-row items-center gap-3 rounded-3xl border border-border bg-background p-3">
          <View className="items-center">
            <View className="size-14 items-center justify-center rounded-full bg-foreground">
              <Text className="text-lg font-bold text-background">{initialsOf(driver.name)}</Text>
            </View>
            <View accessibilityLabel={`Rated ${driver.rating.toFixed(2)} out of 5`} className="-mt-2.5 flex-row items-center gap-0.5 rounded-full border border-border bg-card px-1.5 py-0.5">
              <Icon name="star" filled className="size-3 text-primary" />
              <Text className="text-[11px] font-bold text-card-foreground">{driver.rating.toFixed(2)}</Text>
            </View>
          </View>
          <View className="flex-1">
            <Text numberOfLines={1} className="text-base font-semibold text-foreground">{driver.name}</Text>
            <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{driver.car}</Text>
            {driver.trips ? <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{driver.trips.toLocaleString("en-US")} trips</Text> : null}
          </View>
          <View className="rounded-lg border border-border bg-card px-2 py-1.5">
            <Text className="text-[14px] font-bold tracking-[1.2px] text-card-foreground">{driver.plate}</Text>
          </View>
        </View>

        <View className="mt-3 flex-row gap-2.5">
          {actions.map((a) => (
            <Pressable key={a.id} accessibilityRole="button" accessibilityLabel={a.a11y} onPress={a.press} className={a.id === "share" && shared ? "h-[60px] flex-1 items-center justify-center gap-1 rounded-2xl bg-primary active:opacity-80" : "h-[60px] flex-1 items-center justify-center gap-1 rounded-2xl border border-border bg-card active:bg-muted"}>
              <Icon name={a.icon} className={a.id === "share" && shared ? "size-5 text-primary-foreground" : "size-5 text-card-foreground"} />
              <Text className={a.id === "share" && shared ? "text-[13px] font-semibold text-primary-foreground" : "text-[13px] font-semibold text-card-foreground"}>{a.label}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    </View>
  )
}
