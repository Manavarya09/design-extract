// designlang mobile: Workout live.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the rings and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg } from "./lib/icons"

export type WorkoutInterval = {
  id: string
  name: string
  /** Length in seconds. */
  seconds: number
  /** The heart rate zone to hold, 1 to 5. */
  zone: number
  /** What to aim for, in words: "Pace 4:50 /km". */
  target: string
}

export type WorkoutLiveProps = {
  title?: string
  intervals?: WorkoutInterval[]
  /** Which interval is running, counted from 0. */
  current?: number
  /** Seconds left in the running interval. */
  remaining?: number
  heartRate?: number
  /** Where each of the five zones starts, then where the last one ends, in beats a minute. */
  zones?: [number, number, number, number, number, number]
  /** Minutes and seconds a kilometre: "4:52". */
  pace?: string
  /** Kilometres so far. */
  distance?: number
  paused?: boolean
  onPauseChange?: (paused: boolean) => void
  onSkip?: () => void
  onEnd?: () => void
  onLock?: () => void
  onMusic?: () => void
}

const INTERVALS: WorkoutInterval[] = [
  { id: "warm", name: "Warm up", seconds: 600, zone: 2, target: "Easy, nose breathing" },
  { id: "t1", name: "Threshold", seconds: 240, zone: 4, target: "Pace 4:50 /km" },
  { id: "j1", name: "Easy jog", seconds: 90, zone: 2, target: "Pace 6:10 /km" },
  { id: "t2", name: "Threshold", seconds: 240, zone: 4, target: "Pace 4:50 /km" },
  { id: "j2", name: "Easy jog", seconds: 90, zone: 2, target: "Pace 6:10 /km" },
  { id: "t3", name: "Threshold", seconds: 240, zone: 4, target: "Pace 4:45 /km" },
  { id: "j3", name: "Easy jog", seconds: 90, zone: 2, target: "Pace 6:10 /km" },
  { id: "s1", name: "Strides", seconds: 120, zone: 5, target: "Fast and relaxed" },
  { id: "cool", name: "Cool down", seconds: 480, zone: 1, target: "Walk or easy jog" },
]

const ZONES: [number, number, number, number, number, number] = [98, 118, 138, 158, 172, 190]
const ZONE_NAMES = ["Recovery", "Easy", "Aerobic", "Threshold", "Maximum"]

const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, Math.floor(s % 60))).padStart(2, "0")}`

// An arc from twelve o'clock, clockwise, around (c, c), for a share between 0 and 1.
function arc(c: number, r: number, share: number) {
  const part = Math.min(Math.max(share, 0.004), 0.9999)
  const angle = part * Math.PI * 2
  return `M${c} ${c - r}A${r} ${r} 0 ${part > 0.5 ? 1 : 0} 1 ${(c + r * Math.sin(angle)).toFixed(2)} ${(c - r * Math.cos(angle)).toFixed(2)}`
}

const end = (c: number, r: number, share: number) => {
  const angle = Math.min(Math.max(share, 0.004), 0.9999) * Math.PI * 2
  return [c + r * Math.sin(angle), c - r * Math.cos(angle)]
}

export function WorkoutLive({
  title = "Tempo intervals",
  intervals = INTERVALS,
  current = 3,
  remaining = 168,
  heartRate = 164,
  zones = ZONES,
  pace = "4:52",
  distance = 5.84,
  paused = false,
  onPauseChange,
  onSkip,
  onEnd,
  onLock,
  onMusic,
}: WorkoutLiveProps) {
  const now = intervals[Math.min(Math.max(current, 0), intervals.length - 1)]
  const left = Math.min(Math.max(remaining, 0), now.seconds)
  const intervalShare = now.seconds ? (now.seconds - left) / now.seconds : 0
  const total = intervals.reduce((a, i) => a + i.seconds, 0)
  const done = intervals.slice(0, current).reduce((a, i) => a + i.seconds, 0) + (now.seconds - left)
  const workoutShare = total ? done / total : 0
  const upcoming = intervals.slice(current + 1)
  const zone = zones.slice(0, 5).reduce((found, z, i) => (heartRate >= z ? i + 1 : found), 1)
  // The five zones are drawn the same width, so the marker sits within its own zone.
  const within = Math.min(Math.max((heartRate - zones[zone - 1]) / Math.max(1, zones[zone] - zones[zone - 1]), 0), 1)
  const marker = heartRate < zones[0] ? 0 : (zone - 1 + within) / 5
  const onTarget = zone === now.zone

  const size = 268
  const c = size / 2
  const outer = c - 10
  const inner = outer - 22
  const [ox, oy] = end(c, outer, intervalShare)

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-3 pb-1 pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Lock the screen" onPress={onLock} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="lock" className="size-[22px] text-foreground" />
        </Pressable>
        <View className="flex-1 items-center">
          <Text accessibilityRole="header" numberOfLines={1} className="text-[15px] font-semibold text-foreground">{title}</Text>
          <Text className="text-xs font-medium text-muted-foreground">Interval {current + 1} of {intervals.length} · {clock(done)} elapsed</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Music" onPress={onMusic} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="music" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-4">
        <View
          className="mt-3 items-center"
          accessibilityRole="timer"
          accessibilityLabel={`${now.name}, ${Math.floor(left / 60)} minutes ${left % 60} seconds left${paused ? ", paused" : ""}. Workout ${Math.round(workoutShare * 100)} percent done.`}
        >
          <Svg viewBox={`0 0 ${size} ${size}`} fill="none" style={{ width: size, height: size }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            {Array.from({ length: 60 }, (_, i) => {
              const a = (i / 60) * Math.PI * 2
              const r1 = c - 1
              const r2 = c - (i % 5 === 0 ? 5 : 3)
              return <Path key={i} d={`M${(c + r1 * Math.sin(a)).toFixed(1)} ${(c - r1 * Math.cos(a)).toFixed(1)}L${(c + r2 * Math.sin(a)).toFixed(1)} ${(c - r2 * Math.cos(a)).toFixed(1)}`} strokeWidth={1.5} opacity={i % 5 === 0 ? 0.7 : 0.35} className="stroke-muted-foreground" />
            })}
            <Circle cx={c} cy={c} r={outer} strokeWidth={14} className="stroke-border" />
            <Path d={arc(c, outer, intervalShare)} strokeWidth={14} strokeLinecap="round" className="stroke-primary" />
            <Circle cx={ox} cy={oy} r={3.5} className="fill-primary-foreground" />
            <Circle cx={c} cy={c} r={inner} strokeWidth={6} className="stroke-border" />
            <Path d={arc(c, inner, workoutShare)} strokeWidth={6} strokeLinecap="round" className="stroke-foreground" />
          </Svg>
          <View className="absolute inset-0 items-center justify-center">
            <Text className="text-[13px] font-bold uppercase tracking-[2px] text-muted-foreground">{now.name}</Text>
            <Text className="text-[76px] font-bold leading-[82px] tracking-tighter text-foreground">{clock(left)}</Text>
            <Text className="text-[13px] font-medium text-muted-foreground">{now.target}</Text>
            <View className={paused ? "mt-3 rounded-full bg-foreground px-3 py-1" : "mt-3 rounded-full bg-muted px-3 py-1"}>
              <Text className={paused ? "text-xs font-bold text-background" : "text-xs font-semibold text-foreground"}>{paused ? "Paused" : `Hold zone ${now.zone}`}</Text>
            </View>
          </View>
        </View>

        <View className="mx-5 mt-5 flex-row">
          {[
            { label: "Heart rate", value: String(heartRate), unit: "bpm", icon: "heart" as const },
            { label: "Pace", value: pace, unit: "/km", icon: "bolt" as const },
            { label: "Distance", value: distance.toFixed(2), unit: "km", icon: "compass" as const },
          ].map((s, i) => (
            <View key={s.label} className={i === 0 ? "flex-1" : "flex-1 border-l border-border pl-4"}>
              <View className="flex-row items-center gap-1">
                <Icon name={s.icon} filled={s.icon === "heart"} className="size-3.5 text-primary" />
                <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-muted-foreground">{s.label}</Text>
              </View>
              <Text numberOfLines={1} className="mt-1 text-[26px] font-bold leading-8 tracking-tight text-foreground">
                {s.value}
                <Text className="text-[13px] font-medium text-muted-foreground"> {s.unit}</Text>
              </Text>
            </View>
          ))}
        </View>

        <View className="mx-5 mt-5 rounded-3xl border border-border bg-card px-4 pb-3.5 pt-4">
          <View className="flex-row items-baseline justify-between">
            <Text className="text-[15px] font-semibold text-card-foreground">Zone {zone} · {ZONE_NAMES[zone - 1]}</Text>
            <Text className="text-xs font-medium text-muted-foreground">{onTarget ? "On target" : zone > now.zone ? "Ease off" : "Push a little"}</Text>
          </View>
          <View accessibilityRole="image" accessibilityLabel={`Heart rate ${heartRate}, zone ${zone}, ${ZONE_NAMES[zone - 1]}. Target zone ${now.zone}.`} className="mt-4">
            <View className="h-3 flex-row gap-1">
              {[0, 1, 2, 3, 4].map((i) => (
                <View key={i} className={i + 1 === zone ? "flex-1 rounded-full bg-primary" : i + 1 === now.zone ? "flex-1 rounded-full bg-muted-foreground" : "flex-1 rounded-full bg-border"} />
              ))}
            </View>
            <View className="absolute -top-1.5 size-6 rounded-full border-4 border-card bg-foreground" style={{ left: `${marker * 100}%`, marginLeft: -12 }} />
            <View className="mt-2 flex-row justify-between">
              {zones.map((z) => (
                <Text key={z} className="text-[11px] font-medium text-muted-foreground">{z}</Text>
              ))}
            </View>
          </View>
        </View>

        <View className="mx-5 mt-5 flex-row items-baseline justify-between">
          <Text accessibilityRole="header" className="text-lg font-bold tracking-tight text-foreground">Up next</Text>
          <Text className="text-xs font-medium text-muted-foreground">{clock(upcoming.reduce((a, i) => a + i.seconds, 0))} to go after this</Text>
        </View>
        <View className="mx-5 mt-2 overflow-hidden rounded-3xl border border-border bg-card">
          {upcoming.length ? (
            upcoming.map((it, k) => (
              <View key={it.id} className={k < upcoming.length - 1 ? "flex-row items-center gap-3 border-b border-border px-4 py-3" : "flex-row items-center gap-3 px-4 py-3"}>
                <View className="h-8 w-1.5 justify-end overflow-hidden rounded-full bg-muted">
                  <View className={k === 0 ? "w-full rounded-full bg-primary" : "w-full rounded-full bg-muted-foreground"} style={{ height: `${it.zone * 20}%` }} />
                </View>
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-[15px] font-semibold text-card-foreground">{it.name}</Text>
                  <Text numberOfLines={1} className="text-xs text-muted-foreground">Zone {it.zone} · {it.target}</Text>
                </View>
                <Text className="text-[15px] font-semibold text-card-foreground">{clock(it.seconds)}</Text>
              </View>
            ))
          ) : (
            <View className="px-4 py-4">
              <Text className="text-[15px] font-medium text-card-foreground">Last interval. Finish strong.</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <View className="flex-row items-center justify-between border-t border-border px-8 pb-3 pt-3">
        <View className="items-center gap-1">
          <Pressable accessibilityRole="button" accessibilityLabel="End the workout" onPress={onEnd} className="size-16 items-center justify-center rounded-full border border-border bg-card active:bg-muted">
            <Icon name="x" strokeWidth={2.25} className="size-6 text-card-foreground" />
          </Pressable>
          <Text className="text-xs font-medium text-muted-foreground">End</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={paused ? "Resume" : "Pause"} onPress={() => onPauseChange?.(!paused)} className="size-24 items-center justify-center rounded-full bg-primary active:opacity-80">
          <Icon name={paused ? "play" : "pause"} filled strokeWidth={paused ? 1.75 : 3.5} className="size-10 text-primary-foreground" />
        </Pressable>
        <View className="items-center gap-1">
          <Pressable accessibilityRole="button" accessibilityLabel={upcoming[0] ? `Skip to ${upcoming[0].name}` : "Skip to the end"} onPress={onSkip} className="size-16 items-center justify-center rounded-full bg-foreground active:opacity-80">
            <Icon name="skip-forward" filled className="size-6 text-background" />
          </Pressable>
          <Text className="text-xs font-medium text-muted-foreground">Skip</Text>
        </View>
      </View>
    </View>
  )
}
