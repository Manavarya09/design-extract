// designlang mobile: Podcast player.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons, the skip marks and the drawn show art.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type PodcastChapter = {
  id: string
  title: string
  /** Where it starts, in seconds from the beginning. */
  start: number
}

export type PodcastPlayerProps = {
  show?: string
  title?: string
  /** A line above the title, such as the episode number and date. */
  eyebrow?: string
  /** The address of the show art. With none, drawn art is shown. */
  image?: string
  /** What the art shows, for screen readers. */
  imageLabel?: string
  /** Length in seconds. */
  duration?: number
  chapters?: PodcastChapter[]
  /** Seconds played so far. */
  elapsed?: number
  playing?: boolean
  onPlayPause?: () => void
  /** Called with the second to jump to: from a chapter, or a skip. */
  onSeek?: (seconds: number) => void
  speeds?: number[]
  defaultSpeed?: number
  onSpeedChange?: (speed: number) => void
  /** The sleep timer choices in minutes; 0 means the end of the episode. */
  sleepOptions?: number[]
  onSleepChange?: (minutes: number | null) => void
  onClose?: () => void
  onMore?: () => void
}

const CHAPTERS: PodcastChapter[] = [
  { id: "c1", title: "Cold open: the lighthouse log", start: 0 },
  { id: "c2", title: "Who kept the light at Skerrow", start: 262 },
  { id: "c3", title: "The winter of 1953", start: 845 },
  { id: "c4", title: "Letters from the mainland", start: 1490 },
  { id: "c5", title: "Automation and the last keeper", start: 2160 },
  { id: "c6", title: "Listener questions", start: 2710 },
  { id: "c7", title: "Next week", start: 3020 },
]

const clock = (s: number) => {
  const t = Math.max(0, Math.floor(s))
  const h = Math.floor(t / 3600)
  const m = Math.floor((t % 3600) / 60)
  const sec = String(t % 60).padStart(2, "0")
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`
}
const speedLabel = (s: number) => `${s}x`

// The show art: a lighthouse throwing its beam, in the theme's colours.
function DrawnArt() {
  return (
    <Svg viewBox="0 0 100 100" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect width="100" height="100" className="fill-foreground" />
      <Path d="M52 30L100 14v30z" className="fill-primary" opacity="0.55" />
      <Circle cx="22" cy="22" r="1.4" className="fill-background" />
      <Circle cx="34" cy="12" r="1" className="fill-background" />
      <Circle cx="80" cy="64" r="1.2" className="fill-background" />
      <Path d="M44 34h12l4 46H40z" className="fill-background" />
      <Path d="M42 50h16M41 64h18" strokeWidth="4" className="stroke-primary" />
      <Rect x="45" y="24" width="10" height="10" rx="2" className="fill-primary" />
      <Path d="M0 80q12-5 25 0t25 0 25 0 25 0v20H0z" className="fill-primary" />
    </Svg>
  )
}

// A round arrow with the seconds in it: back turns left, forward turns right.
function SkipMark({ back, className }: { back: boolean; className: string }) {
  return (
    <Svg viewBox="0 0 36 36" fill="none" className={className} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d={back ? "M11 7.5A13 13 0 1 1 5.2 19" : "M25 7.5A13 13 0 1 0 30.8 19"} stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" fill="none" />
      <Path d={back ? "M12.5 2.5L10.5 7.8l5.3 2" : "M23.5 2.5l2 5.3-5.3 2"} stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  )
}

export function PodcastPlayer({
  show = "Keepers of the Coast",
  title = "The last keeper of Skerrow Light",
  eyebrow = "Episode 48 · 3 Dec",
  image,
  imageLabel = "Show art",
  duration = 3184,
  chapters = CHAPTERS,
  elapsed = 1118,
  playing = false,
  onPlayPause,
  onSeek,
  speeds = [1, 1.25, 1.5, 2, 0.8],
  defaultSpeed = 1,
  onSpeedChange,
  sleepOptions = [15, 30, 45, 0],
  onSleepChange,
  onClose,
  onMore,
}: PodcastPlayerProps) {
  const [speed, setSpeed] = React.useState(defaultSpeed)
  const [sleep, setSleep] = React.useState<number | null>(null)
  const at = Math.min(Math.max(elapsed, 0), duration)
  const current = Math.max(0, chapters.reduce((found, c, i) => (c.start <= at ? i : found), 0))
  const ends = chapters.map((c, i) => (chapters[i + 1] ? chapters[i + 1].start : duration))
  const seek = (s: number) => onSeek?.(Math.min(Math.max(s, 0), duration))

  const nextSpeed = () => {
    const s = speeds[(speeds.indexOf(speed) + 1) % speeds.length]
    setSpeed(s)
    onSpeedChange?.(s)
  }
  const nextSleep = () => {
    const i = sleep === null ? 0 : sleepOptions.indexOf(sleep) + 1
    const s = i < sleepOptions.length ? sleepOptions[i] : null
    setSleep(s)
    onSleepChange?.(s)
  }
  const sleepWords = sleep === null ? "Sleep timer off" : sleep === 0 ? "End of episode" : `${sleep} min`

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Close the player" onPress={onClose} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-down" className="size-6 text-foreground" />
        </Pressable>
        <View className="flex-1 items-center">
          <Text className="text-[11px] font-semibold uppercase tracking-[1.5px] text-muted-foreground">Now playing</Text>
          <Text numberOfLines={1} className="text-sm font-semibold text-foreground">{show}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="More" onPress={onMore} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="more" strokeWidth={2.5} className="size-6 text-foreground" />
        </Pressable>
      </View>

      <View className="px-5 pt-3">
        <View className="flex-row items-center gap-4">
          {image ? (
            <Image source={{ uri: image }} accessibilityLabel={imageLabel} className="size-[132px] rounded-3xl bg-muted" />
          ) : (
            <View accessibilityRole="image" accessibilityLabel={imageLabel} className="size-[132px] overflow-hidden rounded-3xl bg-muted">
              <DrawnArt />
            </View>
          )}
          <View className="flex-1">
            <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-muted-foreground">{eyebrow}</Text>
            <Text accessibilityRole="header" numberOfLines={3} className="mt-1 text-[22px] font-bold leading-7 tracking-tight text-foreground">{title}</Text>
            <Text numberOfLines={1} className="mt-1 text-sm text-muted-foreground">{show}</Text>
          </View>
        </View>

        <View className="mt-6 flex-row items-end justify-between">
          <View className="flex-1 pr-3">
            <Text className="text-[11px] font-semibold uppercase tracking-[1px] text-muted-foreground">Chapter {current + 1} of {chapters.length}</Text>
            <Text numberOfLines={1} className="mt-0.5 text-base font-semibold text-foreground">{chapters[current]?.title}</Text>
          </View>
        </View>

        <View accessibilityRole="progressbar" accessibilityLabel="Position in the episode" accessibilityValue={{ min: 0, max: duration, now: Math.round(at), text: `${clock(at)} of ${clock(duration)}, chapter ${current + 1}` }} className="mt-3 h-4 flex-row items-center gap-[3px]">
          {chapters.map((c, i) => {
            const len = ends[i] - c.start
            const share = i < current ? 1 : i === current ? (at - c.start) / Math.max(len, 1) : 0
            return (
              <View key={c.id} className="h-1.5 rounded-full bg-border" style={{ flex: Math.max(len, 1) }}>
                {share > 0 ? <View className="h-full rounded-full bg-foreground" style={{ width: `${share * 100}%` }} /> : null}
                {i === current ? <View className="absolute size-4 rounded-full border-[3px] border-background bg-foreground" style={{ left: `${share * 100}%`, top: -5, marginLeft: -8 }} /> : null}
              </View>
            )
          })}
        </View>
        <View className="mt-1.5 flex-row justify-between">
          <Text className="text-xs font-semibold text-foreground">{clock(at)}</Text>
          <Text className="text-xs font-medium text-muted-foreground">-{clock((duration - at) / speed)}{speed !== 1 ? ` at ${speedLabel(speed)}` : ""}</Text>
        </View>

        <View className="mt-3 flex-row items-center justify-between">
          <Pressable accessibilityRole="button" accessibilityLabel={`Playback speed ${speedLabel(speed)}. Change`} onPress={nextSpeed} className="h-11 min-w-[56px] items-center justify-center rounded-full border border-border bg-card px-3 active:opacity-70">
            <Text className="text-[13px] font-bold text-card-foreground">{speedLabel(speed)}</Text>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Back 15 seconds" onPress={() => seek(at - 15)} className="size-14 items-center justify-center rounded-full active:bg-muted">
            <SkipMark back className="size-10 text-foreground" />
            <View className="absolute inset-0 items-center justify-center pt-1">
              <Text className="text-[11px] font-bold text-foreground">15</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? "Pause" : "Play"} onPress={onPlayPause} className="size-20 items-center justify-center rounded-full bg-primary active:opacity-80">
            <Icon name={playing ? "pause" : "play"} filled strokeWidth={playing ? 3.5 : 1.75} className="size-8 text-primary-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Forward 30 seconds" onPress={() => seek(at + 30)} className="size-14 items-center justify-center rounded-full active:bg-muted">
            <SkipMark back={false} className="size-10 text-foreground" />
            <View className="absolute inset-0 items-center justify-center pt-1">
              <Text className="text-[11px] font-bold text-foreground">30</Text>
            </View>
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={`${sleepWords}. Change the sleep timer`} accessibilityState={{ selected: sleep !== null }} onPress={nextSleep} className={sleep === null ? "h-11 min-w-[56px] flex-row items-center justify-center gap-1 rounded-full border border-border bg-card px-3 active:opacity-70" : "h-11 min-w-[56px] flex-row items-center justify-center gap-1 rounded-full bg-secondary px-3 active:opacity-70"}>
            <Icon name="moon" filled={sleep !== null} className={sleep === null ? "size-5 text-card-foreground" : "size-4 text-secondary-foreground"} />
            {sleep !== null ? <Text className="text-[13px] font-bold text-secondary-foreground">{sleep === 0 ? "End" : `${sleep}m`}</Text> : null}
          </Pressable>
        </View>
      </View>

      <View className="mt-5 flex-1 rounded-t-3xl border border-b-0 border-border bg-card">
        <View className="flex-row items-center justify-between px-5 pb-1 pt-4">
          <Text accessibilityRole="header" className="text-[17px] font-bold text-card-foreground">Chapters</Text>
          <Text className="text-xs text-muted-foreground">{chapters.length} · {Math.round(duration / 60)} min</Text>
        </View>
        <ScrollView className="flex-1" contentContainerClassName="px-3 pb-4">
          {chapters.map((c, i) => {
            const on = i === current
            const past = i < current
            return (
              <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`Chapter ${i + 1}, ${c.title}, at ${clock(c.start)}${on ? ", playing now" : ""}`} accessibilityState={{ selected: on }} onPress={() => seek(c.start)} className={on ? "min-h-12 flex-row items-center gap-3 rounded-2xl border border-border bg-muted px-3 py-2.5" : "min-h-12 flex-row items-center gap-3 rounded-2xl border border-card px-3 py-2.5 active:bg-muted"}>
                <Text className={on ? "w-12 text-[13px] font-bold text-foreground" : "w-12 text-[13px] font-medium text-muted-foreground"}>{clock(c.start)}</Text>
                <Text numberOfLines={1} className={on ? "flex-1 text-[15px] font-bold text-foreground" : past ? "flex-1 text-[15px] text-muted-foreground" : "flex-1 text-[15px] text-card-foreground"}>{c.title}</Text>
                {on ? (
                  <View className="h-4 flex-row items-end gap-[3px]" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    {[10, 16, 7].map((h, k) => <View key={k} className="w-[3px] rounded-full bg-primary" style={{ height: h }} />)}
                  </View>
                ) : (
                  <Text className="text-xs text-muted-foreground">{Math.max(1, Math.round((ends[i] - c.start) / 60))} min</Text>
                )}
              </Pressable>
            )
          })}
        </ScrollView>
      </View>
    </View>
  )
}
