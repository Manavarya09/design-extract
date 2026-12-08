// designlang mobile: Cook mode.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the timer ring and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg } from "./lib/icons"

export type CookIngredient = {
  id: string
  /** "2 tbsp". */
  amount: string
  name: string
}

export type CookStep = {
  id: string
  /** A few words for the step: "Sear the ribs". */
  title: string
  /** The instruction, written to be read from across the kitchen. */
  text: string
  /** What this step uses. */
  ingredients?: CookIngredient[]
  /** A timer for the step, in seconds, and its name. */
  timer?: { label: string; seconds: number }
  /** A short tip under the instruction. */
  tip?: string
}

export type CookModeProps = {
  recipe?: string
  /** "Serves 4". */
  serves?: string
  steps?: CookStep[]
  /** The index of the step on show, from 0. */
  step?: number
  onStepChange?: (index: number) => void
  /** Ids of the ingredients ticked off. */
  checked?: string[]
  onToggleIngredient?: (id: string) => void
  /** Seconds left on the step's timer. Leave out for the full time. */
  remaining?: number
  running?: boolean
  onStart?: () => void
  onPause?: () => void
  onReset?: () => void
  onClose?: () => void
}

const STEPS: CookStep[] = [
  {
    id: "s1",
    title: "Season the ribs",
    text: "Pat the short ribs dry and season every side with salt and pepper.",
    ingredients: [
      { id: "ribs", amount: "1.2 kg", name: "Bone-in short ribs" },
      { id: "salt", amount: "2 tsp", name: "Flaky sea salt" },
      { id: "pepper", amount: "1 tsp", name: "Black pepper, cracked" },
    ],
  },
  {
    id: "s2",
    title: "Sear the ribs",
    text: "Sear the ribs in hot oil, two at a time, until deep brown on every side.",
    ingredients: [
      { id: "oil", amount: "2 tbsp", name: "Rapeseed oil" },
      { id: "ribs2", amount: "1.2 kg", name: "Seasoned short ribs" },
    ],
    timer: { label: "Sear each batch", seconds: 480 },
    tip: "Leave them alone. They lift easily once they have browned.",
  },
  {
    id: "s3",
    title: "Soften the vegetables",
    text: "Lower the heat. Add the onion, carrot and celery and cook until soft and golden.",
    ingredients: [
      { id: "onion", amount: "1 large", name: "Brown onion, diced" },
      { id: "carrot", amount: "2", name: "Carrots, diced" },
      { id: "celery", amount: "2 sticks", name: "Celery, diced" },
      { id: "garlic", amount: "4 cloves", name: "Garlic, crushed" },
    ],
    timer: { label: "Soften", seconds: 600 },
  },
  {
    id: "s4",
    title: "Braise",
    text: "Return the ribs, pour in the wine and stock, cover and braise in the oven at 160°C.",
    ingredients: [
      { id: "wine", amount: "300 ml", name: "Red wine" },
      { id: "stock", amount: "500 ml", name: "Beef stock" },
      { id: "thyme", amount: "4 sprigs", name: "Thyme" },
    ],
    timer: { label: "In the oven", seconds: 10800 },
    tip: "The meat is ready when it slides off the bone.",
  },
]

const clock = (s: number) => {
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}` : `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
}
const spoken = (s: number) => {
  const m = Math.floor(s / 60)
  const sec = s % 60
  return `${m} minute${m === 1 ? "" : "s"}${sec ? ` ${sec} seconds` : ""}`
}

function arc(share: number) {
  const part = Math.min(Math.max(share, 0.001), 0.9999)
  const a = part * Math.PI * 2
  return `M30 4A26 26 0 ${part > 0.5 ? 1 : 0} 1 ${(30 + 26 * Math.sin(a)).toFixed(2)} ${(30 - 26 * Math.cos(a)).toFixed(2)}`
}

export function CookMode({
  recipe = "Red wine short ribs",
  serves = "Serves 4",
  steps = STEPS,
  step = 1,
  onStepChange,
  checked = [],
  onToggleIngredient,
  remaining,
  running = false,
  onStart,
  onPause,
  onReset,
  onClose,
}: CookModeProps) {
  const index = Math.min(Math.max(step, 0), Math.max(steps.length - 1, 0))
  const s = steps[index]
  const total = steps.length
  const left = s?.timer ? remaining ?? s.timer.seconds : 0
  const share = s?.timer ? left / s.timer.seconds : 0
  const items = s?.ingredients ?? []
  const done = items.filter((i) => checked.includes(i.id)).length
  const last = index === total - 1

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-1 px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Leave cook mode" onPress={onClose} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="x" className="size-6 text-foreground" />
        </Pressable>
        <View className="flex-1 items-center">
          <Text numberOfLines={1} className="text-[15px] font-semibold text-foreground">{recipe}</Text>
          <Text className="text-xs text-muted-foreground">{serves}</Text>
        </View>
        <View className="size-11" />
      </View>

      <View className="flex-row gap-1.5 px-5 pt-2" accessibilityRole="progressbar" accessibilityLabel={`Step ${index + 1} of ${total}`}>
        {steps.map((x, i) => (
          <View key={x.id} className={i < index ? "h-1 flex-1 rounded-full bg-foreground" : i === index ? "h-1 flex-1 rounded-full bg-primary" : "h-1 flex-1 rounded-full bg-muted"} />
        ))}
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-5">
        <View className="flex-row items-end gap-3">
          <Text className="text-[88px] font-bold leading-[84px] tracking-tighter text-foreground">{String(index + 1).padStart(2, "0")}</Text>
          <View className="flex-1 pb-2.5">
            <Text className="text-[13px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">{`Step ${index + 1} of ${total}`}</Text>
            <Text accessibilityRole="header" numberOfLines={1} className="mt-0.5 text-lg font-bold text-foreground">{s?.title}</Text>
          </View>
        </View>

        <Text className="mt-4 text-[27px] font-semibold leading-[36px] tracking-tight text-foreground">{s?.text}</Text>
        {s?.tip ? (
          <View className="mt-4 flex-row gap-2.5 rounded-2xl bg-muted px-4 py-3">
            <Icon name="info" className="mt-px size-[18px] text-foreground" />
            <Text className="flex-1 text-sm leading-5 text-foreground">{s.tip}</Text>
          </View>
        ) : null}

        {s?.timer ? (
          <View className="mt-5 rounded-3xl border border-border bg-card p-5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className={running ? "size-2 rounded-full bg-primary" : "size-2 rounded-full bg-muted-foreground"} />
                <Text className="text-[13px] font-semibold uppercase tracking-[1.2px] text-muted-foreground">{s.timer.label}</Text>
              </View>
              <Text className="text-[13px] font-medium text-muted-foreground">{running ? "Running" : left === s.timer.seconds ? clock(s.timer.seconds) : "Paused"}</Text>
            </View>
            <View className="mt-3 flex-row items-center gap-4">
              <Text accessibilityLabel={`${spoken(left)} left`} className="flex-1 text-[64px] font-bold leading-[68px] tracking-tighter text-card-foreground">{clock(left)}</Text>
              <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="size-[60px]">
                <Svg viewBox="0 0 60 60" fill="none" className="size-[60px]">
                  <Circle cx={30} cy={30} r={26} strokeWidth={6} className="stroke-border" />
                  <Path d={arc(share)} strokeWidth={6} strokeLinecap="round" className="stroke-primary" />
                </Svg>
              </View>
            </View>
            <View className="mt-4 flex-row gap-3">
              <Pressable accessibilityRole="button" accessibilityLabel="Reset timer" onPress={onReset} className="h-14 w-14 items-center justify-center rounded-full border border-border bg-background active:bg-muted">
                <Icon name="repeat" className="size-[22px] text-foreground" />
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={running ? "Pause timer" : "Start timer"} onPress={running ? onPause : onStart} className={running ? "h-14 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-foreground active:opacity-80" : "h-14 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-primary active:opacity-80"}>
                <Icon name={running ? "pause" : "play"} filled={!running} strokeWidth={2.25} className={running ? "size-5 text-background" : "size-5 text-primary-foreground"} />
                <Text className={running ? "text-base font-semibold text-background" : "text-base font-semibold text-primary-foreground"}>{running ? "Pause" : left < s.timer.seconds ? "Resume" : "Start timer"}</Text>
              </Pressable>
            </View>
          </View>
        ) : null}

        {items.length ? (
          <View className="mt-6">
            <View className="flex-row items-baseline justify-between">
              <Text accessibilityRole="header" className="text-lg font-bold text-foreground">For this step</Text>
              <Text className="text-[13px] text-muted-foreground">{`${done} of ${items.length} ready`}</Text>
            </View>
            <View className="mt-2 overflow-hidden rounded-3xl border border-border">
              {items.map((it, i) => {
                const on = checked.includes(it.id)
                return (
                  <Pressable key={it.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${it.amount} ${it.name}`} onPress={() => onToggleIngredient?.(it.id)} className={i ? "min-h-[56px] flex-row items-center gap-3 border-t border-border px-4 active:bg-muted" : "min-h-[56px] flex-row items-center gap-3 px-4 active:bg-muted"}>
                    <View className={on ? "size-6 items-center justify-center rounded-full bg-foreground" : "size-6 rounded-full border-2 border-border"}>
                      {on ? <Icon name="check" strokeWidth={2.75} className="size-3.5 text-background" /> : null}
                    </View>
                    <Text className={on ? "flex-1 text-base text-muted-foreground line-through" : "flex-1 text-base font-medium text-foreground"}>{it.name}</Text>
                    <Text className={on ? "text-[15px] text-muted-foreground" : "text-[15px] font-semibold text-foreground"}>{it.amount}</Text>
                  </Pressable>
                )
              })}
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View className="flex-row gap-3 border-t border-border bg-background px-5 pb-4 pt-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Previous step" accessibilityState={{ disabled: index === 0 }} disabled={index === 0} onPress={() => onStepChange?.(index - 1)} className="h-16 flex-1 flex-row items-center justify-center gap-2 rounded-3xl border border-border bg-card active:bg-muted disabled:opacity-60">
          <Icon name="arrow-left" className="size-5 text-foreground" />
          <Text className="text-[17px] font-semibold text-card-foreground">Back</Text>
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={last ? "Finish cooking" : `Next step, ${steps[index + 1]?.title}`} onPress={() => onStepChange?.(last ? index : index + 1)} className="h-16 flex-[1.6] flex-row items-center justify-center gap-2 rounded-3xl bg-primary active:opacity-80">
          <Text className="text-[17px] font-semibold text-primary-foreground">{last ? "Finish" : "Next step"}</Text>
          <Icon name={last ? "check" : "arrow-right"} strokeWidth={2.25} className="size-5 text-primary-foreground" />
        </Pressable>
      </View>
    </View>
  )
}
