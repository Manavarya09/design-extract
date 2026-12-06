// designlang mobile: Smart home.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, type IconName } from "./lib/icons"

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
  const here = devices.filter((d) => d.room === room)
  const pairs: SmartHomeDevice[][] = []
  for (let i = 0; i < here.length; i += 2) pairs.push(here.slice(i, i + 2))

  const { min = 16, max = 28, step = 0.5 } = thermostat
  const move = (by: number) => onTargetChange?.(Math.min(max, Math.max(min, Math.round((thermostat.target + by) * 10) / 10)))
  const heating = thermostat.target > thermostat.current
  const state = heating ? "Heating" : thermostat.target < thermostat.current ? "Cooling" : "Holding"
  // A scale of ticks under the number: filled up to the target, one mark for the room now.
  const ticks = Array.from({ length: 25 }, (_, i) => min + ((max - min) * i) / 24)

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-end justify-between px-5 pb-2 pt-2">
        <View className="flex-1">
          <Text className="text-[13px] font-medium leading-[18px] text-muted-foreground">{greeting}</Text>
          <Text accessibilityRole="header" numberOfLines={1} className="text-[30px] font-bold leading-10 text-foreground">{home}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Add a device" onPress={onAdd} className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-muted">
          <Icon name="plus" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerClassName="gap-2 px-5 py-2">
          {rooms.map((r) => {
            const on = r.id === room
            return (
              <Pressable key={r.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onRoomChange?.(r.id)} className={on ? "h-11 items-center justify-center rounded-full bg-primary px-5 active:opacity-80" : "h-11 items-center justify-center rounded-full border border-border bg-card px-5 active:bg-muted"}>
                <Text className={on ? "text-sm font-semibold text-primary-foreground" : "text-sm font-medium text-foreground"}>{r.label}</Text>
              </Pressable>
            )
          })}
        </ScrollView>

        <View className="mt-2 gap-3 px-5">
          {pairs.length === 0 ? (
            <View className="items-center rounded-3xl border border-border bg-card px-6 py-8">
              <Text className="text-base font-semibold text-foreground">No devices here yet</Text>
              <Text className="mt-1 text-center text-sm leading-5 text-muted-foreground">Add one with the plus button above.</Text>
            </View>
          ) : null}
          {pairs.map((pair) => (
            <View key={pair[0].id} className="flex-row gap-3">
              {pair.map((d) => (
                <View key={d.id} className="flex-1 rounded-3xl border border-border bg-card p-4">
                  <View className="flex-row items-center justify-between">
                    <View className={d.on ? "size-11 items-center justify-center rounded-full bg-primary" : "size-11 items-center justify-center rounded-full bg-muted"}>
                      <Icon name={d.icon ?? "bolt"} className={d.on ? "size-[22px] text-primary-foreground" : "size-[22px] text-muted-foreground"} />
                    </View>
                    <Pressable accessibilityRole="switch" accessibilityLabel={d.name} accessibilityState={{ checked: d.on }} onPress={() => onDeviceChange?.(d.id, !d.on)} className="h-11 w-[52px] justify-center active:opacity-70">
                      <View className={d.on ? "h-[30px] w-[52px] justify-center rounded-full bg-primary px-[3px]" : "h-[30px] w-[52px] justify-center rounded-full bg-muted-foreground px-[3px]"}>
                        <View className={d.on ? "size-6 self-end rounded-full bg-primary-foreground" : "size-6 self-start rounded-full bg-background"} />
                      </View>
                    </Pressable>
                  </View>
                  <Text numberOfLines={1} className="mt-3 text-base font-semibold leading-[22px] text-foreground">{d.name}</Text>
                  <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">{d.on ? d.detail ?? "On" : "Off"}</Text>
                </View>
              ))}
              {pair.length === 1 ? <View className="flex-1" /> : null}
            </View>
          ))}
        </View>

        <View className="mx-5 mt-3 rounded-3xl border border-border bg-card px-5 py-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-2">
              <Icon name="flame" className="size-5 text-primary" />
              <Text accessibilityRole="header" className="text-[17px] font-semibold leading-6 text-foreground">{thermostat.label}</Text>
            </View>
            <View className="h-7 justify-center rounded-full bg-secondary px-3">
              <Text className="text-xs font-semibold text-secondary-foreground">{state}</Text>
            </View>
          </View>

          <View className="mt-2 flex-row items-center justify-between">
            <Pressable accessibilityRole="button" accessibilityLabel="Lower the temperature" accessibilityState={{ disabled: thermostat.target <= min }} disabled={thermostat.target <= min} onPress={() => move(-step)} className="size-12 items-center justify-center rounded-full border border-border bg-background active:bg-muted disabled:opacity-60">
              <Icon name="minus" strokeWidth={2.25} className="size-5 text-foreground" />
            </Pressable>
            <View accessibilityRole="adjustable" accessibilityLabel={thermostat.label} accessibilityValue={{ min, max, now: thermostat.target, text: `Set to ${thermostat.target} degrees, now ${thermostat.current}` }} accessibilityLiveRegion="polite" className="items-center">
              <Text className="text-[44px] font-bold leading-[52px] text-foreground">{degrees(thermostat.target)}</Text>
              <Text className="text-[13px] leading-[18px] text-muted-foreground">Now {degrees(thermostat.current)}</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Raise the temperature" accessibilityState={{ disabled: thermostat.target >= max }} disabled={thermostat.target >= max} onPress={() => move(step)} className="size-12 items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-60">
              <Icon name="plus" strokeWidth={2.25} className="size-5 text-primary-foreground" />
            </Pressable>
          </View>

          <View className="mt-4 h-5 flex-row items-end justify-between">
            {ticks.map((t, i) => {
              const filled = t <= thermostat.target
              const now = Math.abs(t - thermostat.current) < (max - min) / 48
              return <View key={i} className={now ? "h-5 w-[3px] rounded-full bg-foreground" : filled ? "h-3 w-[3px] rounded-full bg-primary" : "h-3 w-[3px] rounded-full bg-border"} />
            })}
          </View>
          <View className="mt-1 flex-row justify-between">
            <Text className="text-xs text-muted-foreground">{degrees(min)}</Text>
            <Text className="text-xs text-muted-foreground">{degrees(max)}</Text>
          </View>
        </View>

        <Text accessibilityRole="header" className="mt-5 px-5 text-xl font-bold text-foreground">{scenesTitle}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-5 pt-3">
          {scenes.map((s) => {
            const on = s.id === scene
            return (
              <Pressable key={s.id} accessibilityRole="button" accessibilityState={{ selected: on }} onPress={() => onSceneChange?.(s.id)} className={on ? "h-14 flex-row items-center gap-3 rounded-2xl bg-primary pl-3 pr-5 active:opacity-80" : "h-14 flex-row items-center gap-3 rounded-2xl border border-border bg-card pl-3 pr-5 active:bg-muted"}>
                <View className={on ? "size-8 items-center justify-center rounded-full bg-primary-foreground" : "size-8 items-center justify-center rounded-full bg-secondary"}>
                  <Icon name={s.icon} className={on ? "size-[18px] text-primary" : "size-[18px] text-secondary-foreground"} />
                </View>
                <Text className={on ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] font-semibold text-foreground"}>{s.label}</Text>
              </Pressable>
            )
          })}
        </ScrollView>
      </ScrollView>
    </View>
  )
}
