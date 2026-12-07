// designlang mobile: Smart home.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the dial and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg, type IconName } from "./lib/icons"

export type SmartHomeRoom = { id: string; label: string }

export type SmartHomeDevice = {
  id: string
  name: string
  /** The id of the room it is in. */
  room: string
  on: boolean
  /** What to say under the name while it is on, such as "60% bright". Off reads "Off". */
  detail?: string
  icon?: IconName
}

export type SmartHomeScene = { id: string; label: string; icon: IconName }

export type SmartHomeThermostat = {
  label: string
  /** The temperature it is set to. */
  target: number
  /** The temperature the room is at now. */
  current: number
  min?: number
  max?: number
  /** How far one press of minus or plus moves the target. */
  step?: number
}

export type SmartHomeProps = {
  greeting?: string
  /** The home's name, as the screen's title. */
  home?: string
  rooms?: SmartHomeRoom[]
  /** The id of the room whose devices are shown. */
  room?: string
  onRoomChange?: (id: string) => void
  devices?: SmartHomeDevice[]
  /** Called with the device's id and the state its switch was moved to. */
  onDeviceChange?: (id: string, on: boolean) => void
  thermostat?: SmartHomeThermostat
  /** Called with the new target after minus or plus. */
  onTargetChange?: (target: number) => void
  scenesTitle?: string
  scenes?: SmartHomeScene[]
  /** The id of the scene that is running, if any. */
  scene?: string
  onSceneChange?: (id: string) => void
  onAdd?: () => void
}

const ROOMS: SmartHomeRoom[] = [
  { id: "living", label: "Living room" },
  { id: "kitchen", label: "Kitchen" },
  { id: "bedroom", label: "Bedroom" },
  { id: "office", label: "Office" },
]

const DEVICES: SmartHomeDevice[] = [
  { id: "lamp", name: "Floor lamp", room: "living", on: true, detail: "60% bright", icon: "bolt" },
  { id: "speaker", name: "Speaker", room: "living", on: false, detail: "Playing", icon: "music" },
  { id: "door", name: "Front door", room: "living", on: true, detail: "Locked", icon: "lock" },
  { id: "camera", name: "Porch camera", room: "living", on: false, detail: "Recording", icon: "camera" },
]

const SCENES: SmartHomeScene[] = [
  { id: "morning", label: "Morning", icon: "clock" },
  { id: "movie", label: "Movie night", icon: "play" },
  { id: "away", label: "Away", icon: "shield" },
  { id: "sleep", label: "Sleep", icon: "moon" },
]

const THERMOSTAT: SmartHomeThermostat = { label: "Thermostat", target: 21, current: 19.5, min: 16, max: 28, step: 0.5 }

const degrees = (n: number) => `${Number.isInteger(n) ? n : n.toFixed(1)}°`

// The dial: a 270 degree sweep from the lower left, on a 240 by 240 drawing.
const C = 120
const R = 96
const point = (share: number, r = R) => {
  const a = ((-135 + share * 270) * Math.PI) / 180
  return [C + r * Math.sin(a), C - r * Math.cos(a)]
}
const sweep = (from: number, to: number) => {
  const [x1, y1] = point(from)
  const [x2, y2] = point(Math.max(to, from + 0.001))
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${R} ${R} 0 ${(to - from) * 270 > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

export function SmartHome({
  greeting = "Good evening",
  home = "Juniper Lane",
  rooms = ROOMS,
  room = "living",
  onRoomChange,
  devices = DEVICES,
  onDeviceChange,
  thermostat = THERMOSTAT,
  onTargetChange,
  scenesTitle = "Scenes",
  scenes = SCENES,
  scene,
  onSceneChange,
  onAdd,
}: SmartHomeProps) {
  const { target, current, min = 16, max = 28, step = 0.5 } = thermostat
  const share = (target - min) / (max - min)
  const now = (Math.min(Math.max(current, min), max) - min) / (max - min)
  const shown = devices.filter((d) => d.room === room)
  const [knobX, knobY] = point(share)
  const heating = target > current
  const set = (next: number) => onTargetChange?.(Math.min(max, Math.max(min, Math.round(next / step) * step)))

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-5 pt-1">
        <View className="flex-1">
          <Text className="text-[13px] font-medium leading-[18px] text-muted-foreground">{greeting}</Text>
          <Text accessibilityRole="header" numberOfLines={1} className="text-[28px] font-bold leading-9 tracking-tight text-foreground">{home}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Add a device" onPress={onAdd} className="size-11 items-center justify-center rounded-full border border-border active:bg-muted">
          <Icon name="plus" className="size-5 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <ScrollView horizontal accessibilityRole="tablist" className="mt-4 grow-0" contentContainerClassName="gap-2 px-5">
          {rooms.map((r) => {
            const on = r.id === room
            return (
              <Pressable key={r.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onRoomChange?.(r.id)} className={on ? "h-11 justify-center rounded-full bg-foreground px-5" : "h-11 justify-center rounded-full border border-border px-5 active:bg-muted"}>
                <Text className={on ? "text-sm font-semibold text-background" : "text-sm font-medium text-foreground"}>{r.label}</Text>
              </Pressable>
            )
          })}
        </ScrollView>

        <View className="mt-2 items-center">
          <View accessibilityRole="adjustable" accessibilityLabel={thermostat.label} accessibilityValue={{ min, max, now: target, text: `Set to ${degrees(target)}, room is ${degrees(current)}` }} className="size-[272px]">
            <Svg viewBox="0 0 240 240" fill="none" className="size-[272px]">
              {Array.from({ length: 49 }, (_, i) => {
                const t = i / 48
                const [x1, y1] = point(t, 118)
                const [x2, y2] = point(t, i % 4 === 0 ? 108 : 112)
                return <Path key={i} d={`M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}`} strokeWidth={1.5} strokeLinecap="round" className={t <= share ? "stroke-foreground" : "stroke-border"} />
              })}
              <Path d={sweep(0, 1)} strokeWidth={14} strokeLinecap="round" className="stroke-border" />
              <Path d={sweep(0, share)} strokeWidth={14} strokeLinecap="round" className="stroke-primary" />
              <Circle cx={point(now)[0]} cy={point(now)[1]} r={3} className="fill-foreground" />
              <Circle cx={knobX} cy={knobY} r={13} strokeWidth={4} className="fill-background stroke-primary" />
            </Svg>
            <View className="absolute inset-0 items-center justify-center">
              <Text className="text-[11px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">{heating ? "Heating to" : "Holding"}</Text>
              <Text accessibilityLiveRegion="polite" className="text-[64px] font-bold leading-[68px] tracking-tighter text-foreground">{degrees(target)}</Text>
              <View className="flex-row items-center gap-1.5 rounded-full bg-muted px-3 py-1">
                <View className="size-1.5 rounded-full bg-foreground" />
                <Text className="text-xs font-medium text-foreground">Now {degrees(current)}</Text>
              </View>
            </View>
          </View>
          <View className="-mt-12 w-full flex-row items-center justify-between px-8">
            <Pressable accessibilityRole="button" accessibilityLabel={`Lower to ${degrees(Math.max(min, target - step))}`} disabled={target <= min} onPress={() => set(target - step)} className="size-14 items-center justify-center rounded-full border border-border bg-card active:bg-muted disabled:opacity-60">
              <Icon name="minus" strokeWidth={2.25} className="size-6 text-foreground" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={`Raise to ${degrees(Math.min(max, target + step))}`} disabled={target >= max} onPress={() => set(target + step)} className="size-14 items-center justify-center rounded-full bg-foreground active:opacity-80 disabled:opacity-60">
              <Icon name="plus" strokeWidth={2.25} className="size-6 text-background" />
            </Pressable>
          </View>
        </View>

        <View className="mt-6 flex-row flex-wrap gap-3 px-5">
          {shown.map((d) => (
            <Pressable key={d.id} accessibilityRole="switch" accessibilityLabel={d.name} accessibilityState={{ checked: d.on }} onPress={() => onDeviceChange?.(d.id, !d.on)} className={d.on ? "h-[124px] w-[47%] grow justify-between rounded-3xl bg-foreground p-4 active:opacity-80" : "h-[124px] w-[47%] grow justify-between rounded-3xl border border-border bg-card p-4 active:opacity-80"}>
              <View className="flex-row items-start justify-between">
                <View className={d.on ? "size-10 items-center justify-center rounded-full bg-background" : "size-10 items-center justify-center rounded-full bg-muted"}>
                  <Icon name={d.icon ?? "bolt"} className="size-5 text-foreground" />
                </View>
                <View className={d.on ? "h-6 w-10 items-end justify-center rounded-full bg-primary px-0.5" : "h-6 w-10 items-start justify-center rounded-full bg-border px-0.5"}>
                  <View className={d.on ? "size-5 rounded-full bg-background" : "size-5 rounded-full bg-muted-foreground"} />
                </View>
              </View>
              <View>
                <Text numberOfLines={1} className={d.on ? "text-[15px] font-semibold text-background" : "text-[15px] font-semibold text-card-foreground"}>{d.name}</Text>
                <Text numberOfLines={1} className={d.on ? "text-[13px] text-background" : "text-[13px] text-muted-foreground"}>{d.on ? d.detail ?? "On" : "Off"}</Text>
              </View>
            </Pressable>
          ))}
        </View>

        {scenes.length ? (
          <>
            <Text accessibilityRole="header" className="mx-5 mt-6 text-lg font-bold text-foreground">{scenesTitle}</Text>
            <ScrollView horizontal className="mt-2 grow-0" contentContainerClassName="gap-2 px-5">
              {scenes.map((sc) => {
                const on = sc.id === scene
                return (
                  <Pressable key={sc.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onSceneChange?.(sc.id)} className={on ? "h-12 flex-row items-center gap-2 rounded-full bg-primary px-4" : "h-12 flex-row items-center gap-2 rounded-full border border-border px-4 active:bg-muted"}>
                    <Icon name={sc.icon} className={on ? "size-[18px] text-primary-foreground" : "size-[18px] text-foreground"} />
                    <Text className={on ? "text-sm font-semibold text-primary-foreground" : "text-sm font-medium text-foreground"}>{sc.label}</Text>
                  </Pressable>
                )
              })}
            </ScrollView>
          </>
        ) : null}
      </ScrollView>
    </View>
  )
}
