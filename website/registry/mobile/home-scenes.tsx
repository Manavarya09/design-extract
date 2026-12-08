// designlang mobile: Home scenes.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, type IconName } from "./lib/icons"

export type HomeScenesRoom = { id: string; label: string }

export type HomeScenesScene = {
  id: string
  label: string
  icon: IconName
  /** A short line under the label, such as "6 devices" or "Lights off, doors locked". */
  detail: string
  /** The ids of the rooms it touches. Leave out for every room. */
  rooms?: string[]
}

export type HomeScenesDevice = {
  id: string
  name: string
  /** The id of its room. */
  room: string
  icon: IconName
  /** From 0 to 100: brightness, how far open, volume. */
  level: number
  /** What the level means, after the number: "% bright", "% open". */
  unit: string
}

export type HomeScenesEnergy = {
  /** The amount used today, such as "8.4". */
  value: string
  unit: string
  /** A line against yesterday, such as "12% less than yesterday". */
  note: string
  /** Use for each hour or block of the day, any scale; the last is now. */
  bars: number[]
  /** Labels under the chart, spread evenly: ["6 am", "Noon", "6 pm", "Now"]. */
  ticks: string[]
}

export type HomeScenesProps = {
  title?: string
  home?: string
  rooms?: HomeScenesRoom[]
  /** The id of the room shown; "all" for every room. */
  room?: string
  onRoomChange?: (id: string) => void
  scenes?: HomeScenesScene[]
  /** The id of the scene that is running. */
  scene?: string
  onSceneChange?: (id: string) => void
  devices?: HomeScenesDevice[]
  /** Called with the device and its new level, after minus or plus. */
  onLevelChange?: (id: string, level: number) => void
  energy?: HomeScenesEnergy
  onAdd?: () => void
}

const ROOMS: HomeScenesRoom[] = [
  { id: "all", label: "All rooms" },
  { id: "living", label: "Living room" },
  { id: "bedroom", label: "Bedroom" },
  { id: "kitchen", label: "Kitchen" },
]

const SCENES: HomeScenesScene[] = [
  { id: "wake", label: "Wake up", icon: "clock", detail: "Blinds open, kettle on", rooms: ["bedroom", "kitchen"] },
  { id: "focus", label: "Focus", icon: "eye", detail: "Cool light, speaker quiet", rooms: ["living"] },
  { id: "movie", label: "Movie night", icon: "play", detail: "Lights at 40%, blinds shut", rooms: ["living"] },
  { id: "away", label: "Away", icon: "shield", detail: "All off, doors locked" },
]

const DEVICES: HomeScenesDevice[] = [
  { id: "ceiling", name: "Ceiling lights", room: "living", icon: "bolt", level: 40, unit: "% bright" },
  { id: "blinds", name: "Window blinds", room: "living", icon: "menu", level: 70, unit: "% open" },
  { id: "speaker", name: "Shelf speaker", room: "living", icon: "music", level: 25, unit: "% volume" },
]

const ENERGY: HomeScenesEnergy = {
  value: "8.4",
  unit: "kWh",
  note: "12% less than yesterday",
  bars: [2, 1, 1, 1, 2, 5, 7, 6, 4, 3, 3, 4, 5, 4, 3, 3, 4, 6, 8, 7],
  ticks: ["Midnight", "6 am", "Noon", "Now"],
}

export function HomeScenes({
  title = "Scenes",
  home = "Alder House",
  rooms = ROOMS,
  room = "all",
  onRoomChange,
  scenes = SCENES,
  scene = "movie",
  onSceneChange,
  devices = DEVICES,
  onLevelChange,
  energy = ENERGY,
  onAdd,
}: HomeScenesProps) {
  const shownScenes = room === "all" ? scenes : scenes.filter((s) => !s.rooms || s.rooms.includes(room))
  const shownDevices = room === "all" ? devices : devices.filter((d) => d.room === room)
  const peak = Math.max(1, ...energy.bars)
  const roomName = (id: string) => rooms.find((r) => r.id === id)?.label ?? ""

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-5 pt-1">
        <View className="flex-1">
          <Text className="text-[13px] font-medium leading-[18px] text-muted-foreground">{home}</Text>
          <Text accessibilityRole="header" className="text-[30px] font-bold leading-9 tracking-tight text-foreground">{title}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Add a scene" onPress={onAdd} className="size-11 items-center justify-center rounded-full bg-foreground active:opacity-80">
          <Icon name="plus" strokeWidth={2.25} className="size-5 text-background" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <ScrollView horizontal accessibilityRole="tablist" className="mt-4 grow-0" contentContainerClassName="gap-2 px-5">
          {rooms.map((r) => {
            const on = r.id === room
            return (
              <Pressable key={r.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onRoomChange?.(r.id)} className={on ? "h-11 justify-center rounded-full bg-secondary px-4" : "h-11 justify-center rounded-full border border-border px-4 active:bg-muted"}>
                <Text className={on ? "text-sm font-semibold text-secondary-foreground" : "text-sm font-medium text-foreground"}>{r.label}</Text>
              </Pressable>
            )
          })}
        </ScrollView>

        <View className="mt-4 flex-row flex-wrap gap-3 px-5">
          {shownScenes.map((s) => {
            const on = s.id === scene
            return (
              <Pressable key={s.id} accessibilityRole="button" accessibilityState={{ selected: on }} accessibilityLabel={`${s.label}, ${s.detail}${on ? ", running" : ""}`} onPress={() => onSceneChange?.(s.id)} className={on ? "h-[148px] w-[47%] grow justify-between rounded-3xl bg-primary p-4 active:opacity-80" : "h-[148px] w-[47%] grow justify-between rounded-3xl border border-border bg-card p-4 active:bg-muted"}>
                <View className="flex-row items-start justify-between">
                  <View className={on ? "size-11 items-center justify-center rounded-2xl bg-primary-foreground" : "size-11 items-center justify-center rounded-2xl border border-border bg-background"}>
                    <Icon name={s.icon} strokeWidth={2} className={on ? "size-[22px] text-primary" : "size-[22px] text-foreground"} />
                  </View>
                  {on ? (
                    <View className="flex-row items-center gap-1.5 rounded-full border border-primary-foreground px-2 py-0.5">
                      <View className="size-1.5 rounded-full bg-primary-foreground" />
                      <Text className="text-[11px] font-bold uppercase tracking-[0.5px] text-primary-foreground">On</Text>
                    </View>
                  ) : null}
                </View>
                <View>
                  <Text numberOfLines={1} className={on ? "text-[17px] font-bold text-primary-foreground" : "text-[17px] font-bold text-card-foreground"}>{s.label}</Text>
                  <Text numberOfLines={2} className={on ? "mt-0.5 text-[13px] leading-[17px] text-primary-foreground" : "mt-0.5 text-[13px] leading-[17px] text-muted-foreground"}>{s.detail}</Text>
                </View>
              </Pressable>
            )
          })}
        </View>

        {shownDevices.length ? (
          <>
            <View className="mx-5 mt-7 flex-row items-baseline justify-between">
              <Text accessibilityRole="header" className="text-lg font-bold text-foreground">Devices</Text>
              <Text className="text-[13px] text-muted-foreground">{shownDevices.length} in this scene</Text>
            </View>
            <View className="mx-5 mt-2 rounded-3xl border border-border bg-card">
              {shownDevices.map((d, i) => (
                <View key={d.id} className={i ? "border-t border-border px-4 pb-2 pt-3.5" : "px-4 pb-2 pt-3.5"}>
                  <View className="flex-row items-center gap-3">
                    <View className="size-10 items-center justify-center rounded-full border border-border bg-background">
                      <Icon name={d.icon} className="size-5 text-foreground" />
                    </View>
                    <View className="flex-1">
                      <Text numberOfLines={1} className="text-[15px] font-semibold text-card-foreground">{d.name}</Text>
                      <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{roomName(d.room)}</Text>
                    </View>
                    <View className="items-end">
                      <Text className="text-[22px] font-bold leading-7 tracking-tight text-card-foreground">{d.level}%</Text>
                      <Text className="text-[11px] font-medium uppercase tracking-[0.5px] text-muted-foreground">{d.unit.replace(/^%\s*/, "")}</Text>
                    </View>
                  </View>
                  <View className="mt-1 flex-row items-center gap-1">
                    <Pressable accessibilityRole="button" accessibilityLabel={`Lower ${d.name}`} disabled={d.level <= 0} onPress={() => onLevelChange?.(d.id, Math.max(0, d.level - 10))} className="-ml-3 size-11 items-center justify-center rounded-full active:bg-muted disabled:opacity-60">
                      <Icon name="minus" strokeWidth={2.25} className="size-[18px] text-foreground" />
                    </Pressable>
                    <View accessibilityRole="progressbar" accessibilityLabel={d.name} accessibilityValue={{ min: 0, max: 100, now: d.level, text: `${d.level}${d.unit}` }} className="h-5 flex-1 justify-center">
                      <View className="h-2 rounded-full bg-border">
                        <View className="h-2 rounded-full bg-foreground" style={{ width: `${d.level}%` }} />
                      </View>
                      <View className="absolute size-5 rounded-full border-[3px] border-foreground bg-background" style={{ left: `${d.level}%`, marginLeft: -10 }} />
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Raise ${d.name}`} disabled={d.level >= 100} onPress={() => onLevelChange?.(d.id, Math.min(100, d.level + 10))} className="-mr-3 size-11 items-center justify-center rounded-full active:bg-muted disabled:opacity-60">
                      <Icon name="plus" strokeWidth={2.25} className="size-[18px] text-foreground" />
                    </Pressable>
                  </View>
                </View>
              ))}
            </View>
          </>
        ) : null}

        <View className="mx-5 mt-4 rounded-3xl border border-border bg-card p-5">
          <View className="flex-row items-center gap-2">
            <Icon name="bolt" filled className="size-4 text-primary" />
            <Text className="text-[13px] font-semibold uppercase tracking-[1px] text-muted-foreground">Energy today</Text>
          </View>
          <View className="mt-1 flex-row items-baseline gap-2">
            <Text className="text-[56px] font-bold leading-[60px] tracking-tighter text-foreground">{energy.value}</Text>
            <Text className="text-xl font-semibold text-foreground">{energy.unit}</Text>
          </View>
          <View className="mt-1 flex-row items-center gap-1">
            <Icon name="arrow-down-left" strokeWidth={2} className="size-4 text-foreground" />
            <Text className="text-[13px] font-medium text-foreground">{energy.note}</Text>
          </View>
          <View accessibilityRole="image" accessibilityLabel={`Energy through the day, ${energy.value} ${energy.unit} so far`} className="mt-5 h-20 flex-row items-end gap-[3px]">
            {energy.bars.map((b, i) => (
              <View key={i} className={i === energy.bars.length - 1 ? "flex-1 rounded-t-lg bg-primary" : "flex-1 rounded-t-lg bg-foreground opacity-80"} style={{ height: `${Math.max(6, (b / peak) * 100)}%` }} />
            ))}
          </View>
          <View className="mt-2 flex-row justify-between">
            {energy.ticks.map((t) => (
              <Text key={t} className="text-[11px] font-medium text-muted-foreground">{t}</Text>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
