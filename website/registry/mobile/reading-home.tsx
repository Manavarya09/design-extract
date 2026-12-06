// designlang mobile: Reading home.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the drawn covers and the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg, type IconName } from "./lib/icons"

export type Book = {
  id: string
  title: string
  author: string
  /** Which colours the drawn cover takes. */
  tone: "primary" | "strong" | "plain"
  /** Which pattern is drawn on the cover. */
  motif: 0 | 1 | 2 | 3
}

export type ReadingTab = { id: string; label: string; icon: IconName }

export type ReadingHomeProps = {
  initials?: string
  current?: Book
  /** How far through the current book, 0 to 1. */
  progress?: number
  /** A line under the author: "Chapter 9 of 14". */
  place?: string
  /** Minutes left at your pace. */
  minutesLeft?: number
  onContinue?: () => void
  /** The year's goal, in books, and how many are done. */
  goal?: number
  done?: number
  /** Minutes read each day this week, Monday first. Today is the last given. */
  week?: number[]
  shelf?: Book[]
  onOpenBook?: (id: string) => void
  onProfile?: () => void
  tabs?: ReadingTab[]
  tab?: string
  onTabChange?: (id: string) => void
}

const CURRENT: Book = { id: "tide", title: "The Tide Clock", author: "Odile Marsh", tone: "primary", motif: 0 }

const SHELF: Book[] = [
  { id: "salt", title: "Salt Roads", author: "Ines Calloway", tone: "strong", motif: 1 },
  { id: "glass", title: "Glasshouse", author: "Tomas Reyes", tone: "plain", motif: 2 },
  { id: "north", title: "North of Quiet", author: "Wren Abbott", tone: "primary", motif: 3 },
  { id: "field", title: "Field Notes", author: "Mira Castellan", tone: "strong", motif: 0 },
]

const TABS: ReadingTab[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "library", label: "Library", icon: "bookmark" },
  { id: "search", label: "Search", icon: "search" },
  { id: "you", label: "You", icon: "user" },
]

const TONES = {
  primary: { bg: "bg-primary", ink: "text-primary-foreground", mark: "stroke-primary-foreground", fill: "fill-primary-foreground" },
  strong: { bg: "bg-foreground", ink: "text-background", mark: "stroke-background", fill: "fill-background" },
  plain: { bg: "border border-border bg-card", ink: "text-card-foreground", mark: "stroke-foreground", fill: "fill-foreground" },
}

// A cover: a pattern, the title and the author, with a darker band for the spine.
function Cover({ book, width }: { book: Book; width: number }) {
  const t = TONES[book.tone]
  const big = width >= 104
  return (
    <View className={`overflow-hidden rounded-lg ${t.bg}`} style={{ width, height: Math.round(width * 1.5) }}>
      <Svg viewBox="0 0 100 150" fill="none" className="absolute inset-0 h-full w-full">
        {book.motif === 0 ? [18, 30, 42].map((r) => <Circle key={r} cx={64} cy={58} r={r} strokeWidth={2} className={t.mark} opacity={0.5} />) : null}
        {book.motif === 1 ? [0, 1, 2, 3, 4].map((i) => <Path key={i} d={`M10 ${30 + i * 12}q20 -10 40 0t40 0`} strokeWidth={2} className={t.mark} opacity={0.5} />) : null}
        {book.motif === 2 ? (
          <>
            <Rect x={24} y={24} width={52} height={52} strokeWidth={2} className={t.mark} opacity={0.5} />
            <Path d="M24 76L76 24" strokeWidth={2} className={t.mark} opacity={0.5} />
          </>
        ) : null}
        {book.motif === 3 ? (
          <>
            <Path d="M10 92L38 44l20 30 14-18 18 36z" className={t.fill} opacity={0.35} />
            <Circle cx={70} cy={34} r={9} className={t.fill} opacity={0.6} />
          </>
        ) : null}
        <Rect x={0} y={0} width={5} height={150} className="fill-foreground" opacity={0.12} />
      </Svg>
      <View className={big ? "mt-auto py-3 pl-3.5 pr-2" : "mt-auto py-2 pl-3 pr-1.5"}>
        <Text numberOfLines={2} className={big ? `text-sm font-bold leading-[17px] ${t.ink}` : `text-[13px] font-bold leading-4 ${t.ink}`}>{book.title}</Text>
        <Text numberOfLines={1} className={big ? `mt-1 text-[11px] font-medium ${t.ink}` : `mt-0.5 text-[10px] font-medium ${t.ink}`}>{book.author}</Text>
      </View>
    </View>
  )
}

export function ReadingHome({
  initials = "MC",
  current = CURRENT,
  progress = 0.62,
  place = "Chapter 9 of 14",
  minutesLeft = 94,
  onContinue,
  goal = 24,
  done = 18,
  week = [32, 45, 0, 28, 51, 64, 22],
  shelf = SHELF,
  onOpenBook,
  onProfile,
  tabs = TABS,
  tab = "home",
  onTabChange,
}: ReadingHomeProps) {
  const peak = Math.max(1, ...week)
  const total = week.reduce((a, b) => a + b, 0)
  const days = ["M", "T", "W", "T", "F", "S", "S"]

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 pt-1">
        <Text accessibilityRole="header" className="text-[34px] font-bold leading-10 tracking-tight text-foreground">Reading</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Your profile" onPress={onProfile} className="size-11 items-center justify-center rounded-full bg-foreground active:opacity-70">
          <Text className="text-sm font-bold text-background">{initials}</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="mx-5 mt-4 flex-row gap-6 rounded-[28px] border border-border bg-card p-4">
          <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="pt-2">
            <View className="absolute left-3 top-0 rotate-6 opacity-40">
              <Cover book={{ ...current, id: "under", title: "", author: "", tone: "strong" }} width={108} />
            </View>
            <View className="-rotate-2 shadow-xl">
              <Cover book={current} width={108} />
            </View>
          </View>
          <View className="flex-1 justify-between py-1">
            <View>
              <Text className="text-[11px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">Now reading</Text>
              <Text numberOfLines={2} className="mt-1 text-xl font-bold leading-6 text-card-foreground">{current.title}</Text>
              <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{current.author}</Text>
            </View>
            <View>
              <Text className="text-[36px] font-bold leading-10 tracking-tighter text-card-foreground">{Math.round(progress * 100)}<Text className="text-lg font-semibold text-muted-foreground">%</Text></Text>
              <View accessibilityRole="progressbar" accessibilityLabel={`${current.title}, ${place}`} accessibilityValue={{ min: 0, max: 100, now: Math.round(progress * 100) }} className="mt-1 h-1.5 flex-row overflow-hidden rounded-full bg-border">
                <View className="h-1.5 rounded-full bg-foreground" style={{ width: `${progress * 100}%` }} />
              </View>
              <Text numberOfLines={1} className="mt-1.5 text-xs text-muted-foreground">{place}, {minutesLeft} min left</Text>
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel={`Continue ${current.title}`} onPress={onContinue} className="mt-3 h-11 flex-row items-center justify-center gap-2 rounded-full bg-foreground active:opacity-80">
              <Icon name="play" filled className="size-3.5 text-background" />
              <Text className="text-sm font-semibold text-background">Continue</Text>
            </Pressable>
          </View>
        </View>

        <View className="mx-5 mt-6">
          <View className="flex-row items-baseline justify-between">
            <Text accessibilityRole="header" className="text-lg font-bold text-foreground">2026 goal</Text>
            <Text className="text-[13px] text-muted-foreground">{goal - done > 0 ? `${goal - done} to go` : "Done"}</Text>
          </View>
          <View className="mt-3 flex-row items-end gap-4">
            <Text className="text-[44px] font-bold leading-[44px] tracking-tighter text-foreground">{done}<Text className="text-xl font-semibold text-muted-foreground">/{goal}</Text></Text>
            <View className="h-12 flex-1 flex-row items-end gap-[3px]" accessibilityRole="image" accessibilityLabel={`${done} of ${goal} books read this year`}>
              {Array.from({ length: goal }, (_, i) => (
                <View key={i} className={i < done ? "flex-1 rounded-[2px] bg-foreground" : "flex-1 rounded-[2px] bg-border"} style={{ height: 30 + ((i * 7) % 5) * 4 }} />
              ))}
            </View>
          </View>
        </View>

        <Text accessibilityRole="header" className="mx-5 mt-6 text-lg font-bold text-foreground">Up next</Text>
        <ScrollView horizontal className="mt-3 grow-0" contentContainerClassName="gap-3 px-5">
          {shelf.map((b) => (
            <Pressable key={b.id} accessibilityRole="button" accessibilityLabel={`${b.title} by ${b.author}`} onPress={() => onOpenBook?.(b.id)} className="w-[96px] active:opacity-80">
              <Cover book={b} width={96} />
              <Text numberOfLines={1} className="mt-2 text-[13px] font-semibold text-foreground">{b.title}</Text>
              <Text numberOfLines={1} className="text-xs text-muted-foreground">{b.author}</Text>
            </Pressable>
          ))}
        </ScrollView>
        <View className="mx-5 mt-6 rounded-3xl border border-border p-4">
          <View className="flex-row items-baseline justify-between">
            <Text accessibilityRole="header" className="text-[15px] font-semibold text-foreground">This week</Text>
            <Text className="text-[13px] text-muted-foreground">{Math.floor(total / 60)}h {total % 60}m read</Text>
          </View>
          <View className="mt-3 flex-row items-end gap-2" accessibilityRole="image" accessibilityLabel={week.map((m, i) => `${days[i]} ${m} minutes`).join(", ")}>
            {week.map((m, i) => (
              <View key={i} className="flex-1 items-center gap-1.5">
                <View className="h-16 w-full items-center justify-end">
                  <View className={i === week.length - 1 ? "w-5 rounded-full bg-primary" : m ? "w-5 rounded-full bg-foreground" : "w-5 rounded-full bg-border"} style={{ height: Math.max(5, (m / peak) * 64) }} />
                </View>
                <Text className={i === week.length - 1 ? "text-[11px] font-bold text-foreground" : "text-[11px] font-medium text-muted-foreground"}>{days[i]}</Text>
              </View>
            ))}
          </View>
        </View>

      </ScrollView>

      <View accessibilityRole="tablist" className="flex-row border-t border-border bg-background px-2 pt-1">
        {tabs.map((item) => {
          const on = item.id === tab
          return (
            <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onTabChange?.(item.id)} className="min-h-14 flex-1 items-center justify-center gap-1 active:opacity-70">
              <Icon name={item.icon} strokeWidth={on ? 2.25 : 1.75} className={on ? "size-6 text-foreground" : "size-6 text-muted-foreground"} />
              <Text className={on ? "text-[11px] font-semibold text-foreground" : "text-[11px] font-medium text-muted-foreground"}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
