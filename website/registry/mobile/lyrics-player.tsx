// designlang mobile: Lyrics player.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the drawn cover.

import * as React from "react"
import { Image, Pressable, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type LyricLine = {
  id: string
  /** When the line starts, in seconds from the top of the track. */
  at: number
  text: string
}

export type LyricsPlayerProps = {
  title?: string
  artist?: string
  album?: string
  /** The address of the cover photograph. With none, a drawn cover is shown. */
  image?: string
  /** What the cover shows, for screen readers. */
  imageLabel?: string
  lines?: LyricLine[]
  /** Length in seconds. */
  duration?: number
  /** Seconds played so far. The line playing is the last one that has started. */
  elapsed?: number
  playing?: boolean
  liked?: boolean
  /** Called with a line's start, in seconds, when the line is pressed. */
  onSeek?: (seconds: number) => void
  onPlayPause?: () => void
  onPrevious?: () => void
  onNext?: () => void
  onLike?: () => void
  onShare?: () => void
  onQueue?: () => void
  onClose?: () => void
}

const LINES: LyricLine[] = [
  { id: "l1", at: 0, text: "The ferry lights are counting down" },
  { id: "l2", at: 6, text: "Every window in the harbour town" },
  { id: "l3", at: 12, text: "I kept your jacket by the door" },
  { id: "l4", at: 18, text: "In case the tide came back for more" },
  { id: "l5", at: 25, text: "So hold the line, hold the line" },
  { id: "l6", at: 31, text: "We are only out of time" },
  { id: "l7", at: 37, text: "If we stop to look behind" },
  { id: "l8", at: 43, text: "So hold the line" },
  { id: "l9", at: 50, text: "Salt on the glass, a quiet street" },
  { id: "l10", at: 56, text: "Your radio still on repeat" },
  { id: "l11", at: 62, text: "I learned the words you never said" },
  { id: "l12", at: 68, text: "And sang them back to you instead" },
]

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`

function Cover() {
  return (
    <Svg viewBox="0 0 100 100" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect width="100" height="100" className="fill-foreground" />
      <Circle cx="50" cy="56" r="26" className="fill-primary" />
      <Path d="M0 64h100v36H0z" className="fill-foreground" />
      <Path d="M12 72h76M22 82h56M34 92h32" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-background" />
    </Svg>
  )
}

export function LyricsPlayer({
  title = "Hold the Line",
  artist = "Juno Harbour",
  album = "Night Ferry",
  image,
  imageLabel,
  lines = LINES,
  duration = 214,
  elapsed = 27,
  playing = false,
  liked = false,
  onSeek,
  onPlayPause,
  onPrevious,
  onNext,
  onLike,
  onShare,
  onQueue,
  onClose,
}: LyricsPlayerProps) {
  const at = Math.min(Math.max(elapsed, 0), duration)
  const current = Math.max(0, lines.reduce((found, l, i) => (l.at <= at ? i : found), -1))
  // Two lines that have passed, the line playing, and what comes after.
  const from = Math.max(0, current - 2)
  const shown = lines.slice(from, from + 8)
  const share = duration ? at / duration : 0

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-4 pb-2 pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Close the player" onPress={onClose} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-down" className="size-6 text-foreground" />
        </Pressable>
        {image ? (
          <Image source={{ uri: image }} accessibilityLabel={imageLabel ? `Cover of ${album}: ${imageLabel}` : `Cover of ${album}`} className="size-12 rounded-lg bg-muted" />
        ) : (
          <View accessibilityRole="image" accessibilityLabel={`Cover of ${album}`} className="size-12 overflow-hidden rounded-lg bg-muted">
            <Cover />
          </View>
        )}
        <View className="flex-1">
          <Text numberOfLines={1} className="text-[15px] font-bold text-foreground">{title}</Text>
          <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{artist} · {album}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={liked ? "Remove from liked songs" : "Add to liked songs"} onPress={onLike} className="size-11 items-center justify-center rounded-full border border-border active:bg-muted">
          <Icon name="heart" filled={liked} className={liked ? "size-5 text-primary" : "size-5 text-foreground"} />
        </Pressable>
      </View>

      <View className="mx-6 mt-3 flex-row items-center gap-2">
        <View className="h-px flex-1 bg-border" />
        <Text className="text-[11px] font-semibold uppercase tracking-[2px] text-muted-foreground">Lyrics</Text>
        <View className="h-px flex-1 bg-border" />
      </View>

      <View className="flex-1 overflow-hidden px-4 pt-4">
        {shown.map((l, k) => {
          const i = from + k
          const past = i < current
          const now = i === current
          return (
            <Pressable
              key={l.id}
              accessibilityRole="button"
              accessibilityLabel={now ? `Playing: ${l.text}` : `Play from ${clock(l.at)}: ${l.text}`}
              accessibilityState={{ selected: now }}
              onPress={() => onSeek?.(l.at)}
              className={now ? "min-h-11 flex-row gap-3 rounded-3xl bg-card px-3 py-3 active:opacity-70" : "min-h-11 flex-row gap-3 rounded-3xl px-3 py-1.5 active:bg-muted"}
            >
              <View className={now ? "w-1 rounded-full bg-primary" : "w-1 rounded-full bg-background"} />
              <Text
                className={
                  now
                    ? "flex-1 text-[32px] font-bold leading-[38px] tracking-tight text-card-foreground"
                    : past
                      ? "flex-1 text-[17px] font-medium leading-6 text-muted-foreground"
                      : "flex-1 text-[24px] font-bold leading-[30px] tracking-tight text-muted-foreground"
                }
              >
                {l.text}
              </Text>
            </Pressable>
          )
        })}
      </View>

      <View className="border-t border-border px-6 pb-3 pt-4">
        <View accessibilityRole="progressbar" accessibilityLabel="Position in the track" accessibilityValue={{ min: 0, max: duration, now: Math.round(at), text: `${clock(at)} of ${clock(duration)}` }} className="h-4 justify-center">
          <View className="h-1 rounded-full bg-border" />
          <View className="absolute left-0 h-1 rounded-full bg-foreground" style={{ width: `${share * 100}%` }} />
          <View className="absolute size-4 rounded-full border-[3px] border-background bg-foreground" style={{ left: `${share * 100}%`, marginLeft: -8 }} />
        </View>
        <View className="mt-1.5 flex-row justify-between">
          <Text className="text-xs font-semibold text-foreground">{clock(at)}</Text>
          <Text className="text-xs font-medium text-muted-foreground">-{clock(duration - at)}</Text>
        </View>

        <View className="mt-2 flex-row items-center justify-between">
          <Pressable accessibilityRole="button" accessibilityLabel="Share these lyrics" onPress={onShare} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="share" className="size-[22px] text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous track" onPress={onPrevious} className="size-14 items-center justify-center rounded-full active:bg-muted">
            <Icon name="skip-back" filled className="size-7 text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? "Pause" : "Play"} onPress={onPlayPause} className="size-[76px] items-center justify-center rounded-full bg-foreground active:opacity-80">
            <Icon name={playing ? "pause" : "play"} filled strokeWidth={playing ? 3.5 : 1.75} className="size-8 text-background" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Next track" onPress={onNext} className="size-14 items-center justify-center rounded-full active:bg-muted">
            <Icon name="skip-forward" filled className="size-7 text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Queue" onPress={onQueue} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="menu" className="size-[22px] text-foreground" />
          </Pressable>
        </View>
      </View>
    </View>
  )
}
