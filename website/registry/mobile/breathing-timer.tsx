// designlang mobile: Breathing timer.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the phase ring.

import * as React from "react"
import { Pressable, Text, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"

export type BreathPhase = {
  kind: "inhale" | "hold" | "exhale"
  seconds: number
  /** A line under the circle, such as "In through the nose". */
  hint?: string
}

export type BreathPattern = {
  id: string
  name: string
  /** The counts, such as "4-7-8". */
  timing: string
  phases: BreathPhase[]
}

export type BreathingTimerProps = {
  title?: string
  /** A line above the title, such as the time of day. */
  eyebrow?: string
  /** Days in a row, shown at the top. Left out, no streak is shown. */
  streak?: number
  patterns?: BreathPattern[]
  pattern?: string
  onPatternChange?: (id: string) => void
  /** Which phase of the pattern is under way, from 0. */
  phase?: number
  /** Whole seconds gone in this phase. */
  second?: number
  /** Which round is under way, from 1. */
  round?: number
  rounds?: number
  running?: boolean
  onStartPause?: () => void
  onReset?: () => void
  onClose?: () => void
}

const PATTERNS: BreathPattern[] = [
  {
    id: "box",
    name: "Box",
    timing: "4-4-4-4",
    phases: [
      { kind: "inhale", seconds: 4, hint: "In through the nose" },
      { kind: "hold", seconds: 4, hint: "Keep the shoulders soft" },
      { kind: "exhale", seconds: 4, hint: "Out through the mouth" },
      { kind: "hold", seconds: 4, hint: "Rest at the bottom" },
    ],
  },
  {
    id: "relax",
    name: "Relax",
    timing: "4-7-8",
    phases: [
      { kind: "inhale", seconds: 4, hint: "Quietly, through the nose" },
      { kind: "hold", seconds: 7, hint: "Hold without strain" },
      { kind: "exhale", seconds: 8, hint: "A long, slow sigh out" },
    ],
  },
  {
    id: "coherent",
    name: "Coherent",
    timing: "5-5",
    phases: [
      { kind: "inhale", seconds: 5, hint: "Fill from the belly up" },
      { kind: "exhale", seconds: 5, hint: "Let it fall away" },
    ],
  },
]

const SHORT = { inhale: "In", hold: "Hold", exhale: "Out" } as const
const WORD = { inhale: "Breathe in", hold: "Hold", exhale: "Breathe out" } as const
const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.max(0, s) % 60).padStart(2, "0")}`

// An arc on a circle of radius r around (c, c), from one angle to another in degrees, 0 at the top.
function arc(c: number, r: number, from: number, to: number) {
  const pt = (a: number) => [c + r * Math.sin((a * Math.PI) / 180), c - r * Math.cos((a * Math.PI) / 180)]
  const [x1, y1] = pt(from)
  const [x2, y2] = pt(to)
  return `M${x1.toFixed(2)} ${y1.toFixed(2)}A${r} ${r} 0 ${to - from > 180 ? 1 : 0} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`
}

export function BreathingTimer({
  title = "Wind down",
  eyebrow = "Tuesday evening",
  streak = 12,
  patterns = PATTERNS,
  pattern = "box",
  onPatternChange,
  phase = 0,
  second = 0,
  round = 1,
  rounds = 6,
  running = false,
  onStartPause,
  onReset,
  onClose,
}: BreathingTimerProps) {
  const p = patterns.find((x) => x.id === pattern) ?? patterns[0]
  const now = p.phases[Math.min(phase, p.phases.length - 1)]
  const cycle = p.phases.reduce((a, x) => a + x.seconds, 0)
  const gone = p.phases.slice(0, phase).reduce((a, x) => a + x.seconds, 0) + second
  const left = (rounds - round) * cycle + (cycle - gone)
  const share = Math.min(1, (second + 1) / now.seconds)

  // How full the lungs are: grows on the way in, shrinks on the way out, and a hold keeps the last.
  const before = p.phases[(phase - 1 + p.phases.length) % p.phases.length]
  const fill = now.kind === "inhale" ? share : now.kind === "exhale" ? 1 - share : before.kind === "inhale" ? 1 : 0
  const core = Math.round(136 + 70 * fill)

  // The ring around the circle: one arc per phase, filled as it passes.
  const C = 140
  const R = 134
  let at = 0
  const arcs = p.phases.map((x, i) => {
    const from = (at / cycle) * 360
    at += x.seconds
    const to = (at / cycle) * 360
    const done = i < phase ? 1 : i === phase ? share : 0
    return { key: i, from: from + 3, to: to - 3, done }
  })

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="End the session" onPress={onClose} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="x" className="size-6 text-foreground" />
        </Pressable>
        <View className="flex-1" />
        {streak ? (
          <View accessibilityLabel={`${streak} days in a row`} className="mr-2 h-9 flex-row items-center gap-1.5 rounded-full border border-border bg-card px-3">
            <Icon name="flame" filled className="size-4 text-primary" />
            <Text className="text-[13px] font-semibold text-card-foreground">{streak} days</Text>
          </View>
        ) : null}
      </View>

      <View className="px-6 pt-1">
        <Text className="text-[13px] font-medium text-muted-foreground">{eyebrow}</Text>
        <Text accessibilityRole="header" className="text-[34px] font-bold leading-10 tracking-tight text-foreground">{title}</Text>
      </View>

      <View className="flex-1 items-center justify-center">
        <View className="size-[280px] items-center justify-center">
          <View className="absolute inset-0">
            <Svg viewBox="0 0 280 280" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
              {arcs.map((a) => (
                <Path key={`b${a.key}`} d={arc(C, R, a.from, a.to)} fill="none" strokeWidth={5} strokeLinecap="round" className="stroke-border" />
              ))}
              {arcs.filter((a) => a.done > 0).map((a) => (
                <Path key={`d${a.key}`} d={arc(C, R, a.from, a.from + Math.max(0.5, (a.to - a.from) * a.done))} fill="none" strokeWidth={5} strokeLinecap="round" className="stroke-foreground" />
              ))}
            </Svg>
          </View>
          <View className="absolute rounded-full bg-primary opacity-10" style={{ width: core + 48, height: core + 48 }} />
          <View className="absolute rounded-full bg-primary opacity-20" style={{ width: core + 24, height: core + 24 }} />
          <View accessibilityLiveRegion="polite" accessibilityLabel={`${WORD[now.kind]}, ${now.seconds - second} seconds`} className="items-center justify-center rounded-full bg-primary" style={{ width: core, height: core }}>
            <Text className="text-[15px] font-semibold text-primary-foreground">{WORD[now.kind]}</Text>
            <Text className="text-[68px] font-bold leading-[72px] tracking-tighter text-primary-foreground">{now.seconds - second}</Text>
          </View>
        </View>
        <Text className="mt-5 text-[15px] text-muted-foreground">{now.hint ?? " "}</Text>
        <View className="mt-3 flex-row items-center gap-1.5" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {p.phases.map((x, i) => (
            <View key={i} className={i === phase ? "rounded-full bg-muted px-2.5 py-1" : "rounded-full px-2.5 py-1"}>
              <Text className={i === phase ? "text-xs font-bold text-foreground" : "text-xs text-muted-foreground"}>{SHORT[x.kind]} {x.seconds}</Text>
            </View>
          ))}
        </View>
      </View>

      <View className="px-6">
        <View className="flex-row items-end justify-between">
          <Text className="text-[13px] font-semibold text-foreground">Round {round} of {rounds}</Text>
          <Text className="text-[13px] text-muted-foreground">{clock(left)} left</Text>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel="Session" accessibilityValue={{ min: 0, max: rounds, now: round - 1, text: `Round ${round} of ${rounds}, ${clock(left)} left` }} className="mt-2 flex-row gap-1">
          {Array.from({ length: rounds }, (_, i) => (
            <View key={i} className="h-1.5 flex-1 overflow-hidden rounded-full bg-border">
              {i < round - 1 ? <View className="h-full w-full bg-foreground" /> : i === round - 1 ? <View className="h-full bg-foreground" style={{ width: `${(gone / cycle) * 100}%` }} /> : null}
            </View>
          ))}
        </View>

        <View accessibilityRole="radiogroup" accessibilityLabel="Breathing pattern" className="mt-5 flex-row gap-2">
          {patterns.map((x) => {
            const on = x.id === p.id
            return (
              <Pressable key={x.id} accessibilityRole="radio" accessibilityLabel={`${x.name}, ${x.timing}`} accessibilityState={{ checked: on }} onPress={() => onPatternChange?.(x.id)} className={on ? "min-h-[60px] flex-1 justify-center rounded-2xl border-2 border-foreground bg-card px-3 active:opacity-80" : "min-h-[60px] flex-1 justify-center rounded-2xl border-2 border-border bg-card px-3 active:opacity-80"}>
                <Text className="text-[15px] font-bold text-card-foreground">{x.name}</Text>
                <Text className="text-xs text-muted-foreground">{x.timing}</Text>
              </Pressable>
            )
          })}
        </View>

        <View className="mb-3 mt-4 flex-row items-center gap-3">
          <Pressable accessibilityRole="button" accessibilityLabel="Start again" onPress={onReset} className="size-14 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
            <Icon name="repeat" className="size-6 text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onStartPause} className="h-14 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-primary active:opacity-80">
            <Icon name={running ? "pause" : "play"} filled strokeWidth={running ? 3 : 1.75} className="size-5 text-primary-foreground" />
            <Text className="text-base font-bold text-primary-foreground">{running ? "Pause" : gone > 0 || round > 1 ? "Resume" : "Start"}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  )
}
