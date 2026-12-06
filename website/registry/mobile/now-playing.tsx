// designlang mobile: Now playing.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the drawn covers.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type Track = {
  id: string
  title: string
  artist: string
  /** Length in seconds. */
  duration: number
  /** The address of the cover photograph. With none, a drawn cover is shown. */
  image?: string
  /** What the cover shows, for screen readers. "Cover of" and the title when left out. */
  imageLabel?: string
  /** Which of the four drawn covers to show when there is no photograph. */
  cover?: 0 | 1 | 2 | 3
}

export type NowPlayingProps = {
  track?: Track
  /** Where the music comes from, shown in the header. */
  source?: string
  /** Seconds played so far. */
  elapsed?: number
  playing?: boolean
  liked?: boolean
  /** The tracks that follow. The first three are shown. */
  upNext?: Track[]
  defaultShuffle?: boolean
  defaultRepeat?: boolean
  onPlayPause?: () => void
  onPrevious?: () => void
  onNext?: () => void
  onLike?: () => void
  onShuffleChange?: (shuffle: boolean) => void
  onRepeatChange?: (repeat: boolean) => void
  /** Called with a track's id when its row under "Up next" is pressed. */
  onPickTrack?: (id: string) => void
  onClose?: () => void
  onMore?: () => void
}

const TRACK: Track = { id: "low-tide", title: "Low Tide Radio", artist: "Marlo Venn", duration: 228, cover: 0 }

const UP_NEXT: Track[] = [
  { id: "paper-moons", title: "Paper Moons", artist: "The Halvards", duration: 201, cover: 1 },
  { id: "north-window", title: "North Window", artist: "Sunna Oye", duration: 254, cover: 2 },
  { id: "slow-engine", title: "Slow Engine", artist: "Marlo Venn", duration: 187, cover: 3 },
]

const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, "0")}`

// The album covers, drawn in the theme's colours.
function Cover({ kind = 0 }: { kind?: number }) {
  return (
    <Svg viewBox="0 0 100 100" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {kind === 1 ? (
        <>
          <Rect width="100" height="100" className="fill-primary" />
          {[12, 22, 32, 42].map((r) => (
            <Circle key={r} cx="50" cy="50" r={r} fill="none" strokeWidth="3" className="stroke-primary-foreground" />
          ))}
          <Circle cx="50" cy="50" r="4" className="fill-primary-foreground" />
        </>
      ) : kind === 2 ? (
        <>
          <Rect width="100" height="100" className="fill-muted" />
          <Circle cx="70" cy="30" r="12" className="fill-primary" />
          <Path d="M-5 100L32 38l37 62z" className="fill-foreground" />
          <Path d="M40 100l32-46 33 46z" className="fill-primary" />
        </>
      ) : kind === 3 ? (
        <>
          <Rect width="100" height="100" className="fill-foreground" />
          <Path d="M20 60a30 30 0 0 1 60 0z" className="fill-primary" />
          <Path d="M14 70h72M24 80h52M34 90h32" fill="none" strokeWidth="4" strokeLinecap="round" className="stroke-background" />
        </>
      ) : (
        <>
          <Rect width="100" height="100" className="fill-muted" />
          <Circle cx="50" cy="44" r="27" className="fill-primary" />
          <Path d="M0 58h100v42H0z" className="fill-muted" />
          <Path d="M-2 66q8.500-6 17 0t17 0 17 0 17 0 17 0 17 0M-2 77q8.500-6 17 0t17 0 17 0 17 0 17 0 17 0M-2 88q8.500-6 17 0t17 0 17 0 17 0 17 0 17 0" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-foreground" />
        </>
      )}
    </Svg>
  )
}

// Crossed arrows: there is no shuffle icon in the shared set.
function ShuffleIcon({ className }: { className: string }) {
  return (
    <Svg viewBox="0 0 24 24" fill="none" className={className} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {["M3.5 7H7l8 10h5", "M3.5 17H7l2.200-2.750", "M12.800 9.750L15 7h5", "M17.5 4.5L20 7l-2.5 2.5", "M17.5 14.5L20 17l-2.5 2.5"].map((d) => (
        <Path key={d} d={d} stroke="currentColor" fill="none" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </Svg>
  )
}

export function NowPlaying({
  track = TRACK,
  source = "Evening drive",
  elapsed = 72,
  playing = false,
  liked = false,
  upNext = UP_NEXT,
  defaultShuffle = false,
  defaultRepeat = false,
  onPlayPause,
  onPrevious,
  onNext,
  onLike,
  onShuffleChange,
  onRepeatChange,
  onPickTrack,
  onClose,
  onMore,
}: NowPlayingProps) {
  const [shuffle, setShuffle] = React.useState(defaultShuffle)
  const [repeat, setRepeat] = React.useState(defaultRepeat)
  const at = Math.min(Math.max(elapsed, 0), track.duration)
  const percent = track.duration > 0 ? (at / track.duration) * 100 : 0

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-3 py-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Close the player" onPress={onClose} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-down" className="size-6 text-foreground" />
        </Pressable>
        <View className="flex-1 items-center">
          <Text className="text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">Playing from</Text>
          <Text numberOfLines={1} className="text-sm font-semibold text-foreground">{source}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="More" onPress={onMore} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="more" strokeWidth={2.5} className="size-6 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-6 pb-6 pt-2">
        {track.image ? (
          <Image source={{ uri: track.image }} accessibilityLabel={track.imageLabel ? `Cover of ${track.title}: ${track.imageLabel}` : `Cover of ${track.title}`} className="size-[252px] self-center rounded-3xl border border-border bg-muted" />
        ) : (
          <View accessibilityRole="image" accessibilityLabel={`Cover of ${track.title}`} className="size-[252px] self-center overflow-hidden rounded-3xl border border-border bg-muted">
            <Cover kind={track.cover} />
          </View>
        )}

        <View className="mt-5 flex-row items-center gap-3">
          <View className="flex-1">
            <Text accessibilityRole="header" numberOfLines={1} className="text-2xl font-bold leading-8 text-foreground">{track.title}</Text>
            <Text numberOfLines={1} className="text-base leading-6 text-muted-foreground">{track.artist}</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={liked ? "Remove from liked songs" : "Add to liked songs"} onPress={onLike} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="heart" filled={liked} className={liked ? "size-6 text-primary" : "size-6 text-foreground"} />
          </Pressable>
        </View>

        <View accessibilityRole="progressbar" accessibilityLabel="Position in the track" accessibilityValue={{ min: 0, max: track.duration, now: Math.round(at), text: `${clock(at)} of ${clock(track.duration)}` }} className="mt-3 h-4 justify-center">
          <View className="h-1.5 overflow-hidden rounded-full bg-border">
            <View className="h-full rounded-full bg-primary" style={{ width: `${percent}%` }} />
          </View>
          <View className="absolute size-3.5 rounded-full bg-primary" style={{ left: `${percent}%`, marginLeft: -7 }} />
        </View>
        <View className="mt-1 flex-row justify-between">
          <Text className="text-xs font-medium text-muted-foreground">{clock(at)}</Text>
          <Text className="text-xs font-medium text-muted-foreground">-{clock(track.duration - at)}</Text>
        </View>

        <View className="mt-2 flex-row items-center justify-between">
          <Pressable accessibilityRole="switch" accessibilityLabel="Shuffle" accessibilityState={{ checked: shuffle }} onPress={() => { setShuffle(!shuffle); onShuffleChange?.(!shuffle) }} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <ShuffleIcon className={shuffle ? "size-6 text-primary" : "size-6 text-muted-foreground"} />
            <View className={shuffle ? "mt-0.5 size-1 rounded-full bg-primary" : "mt-0.5 size-1 rounded-full bg-background"} />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Previous track" onPress={onPrevious} className="size-14 items-center justify-center rounded-full active:bg-muted">
            <Icon name="skip-back" filled className="size-7 text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel={playing ? "Pause" : "Play"} onPress={onPlayPause} className="size-[72px] items-center justify-center rounded-full bg-primary active:opacity-80">
            <Icon name={playing ? "pause" : "play"} filled strokeWidth={playing ? 3.5 : 1.75} className="size-8 text-primary-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Next track" onPress={onNext} className="size-14 items-center justify-center rounded-full active:bg-muted">
            <Icon name="skip-forward" filled className="size-7 text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="switch" accessibilityLabel="Repeat" accessibilityState={{ checked: repeat }} onPress={() => { setRepeat(!repeat); onRepeatChange?.(!repeat) }} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="repeat" className={repeat ? "size-6 text-primary" : "size-6 text-muted-foreground"} />
            <View className={repeat ? "mt-0.5 size-1 rounded-full bg-primary" : "mt-0.5 size-1 rounded-full bg-background"} />
          </Pressable>
        </View>

        <Text accessibilityRole="header" className="mt-5 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Up next</Text>
        <View className="mt-1">
          {upNext.slice(0, 3).map((t) => (
            <Pressable key={t.id} accessibilityRole="button" accessibilityLabel={`Play ${t.title} by ${t.artist}, ${clock(t.duration)}`} onPress={() => onPickTrack?.(t.id)} className="min-h-[60px] flex-row items-center gap-3 active:opacity-70">
              {t.image ? (
                // Decoration here: the row's own name says the title and artist.
                <Image source={{ uri: t.image }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="size-12 rounded-lg border border-border bg-muted" />
              ) : (
                <View className="size-12 overflow-hidden rounded-lg border border-border bg-muted">
                  <Cover kind={t.cover} />
                </View>
              )}
              <View className="flex-1">
                <Text numberOfLines={1} className="text-[15px] font-semibold leading-5 text-foreground">{t.title}</Text>
                <Text numberOfLines={1} className="text-[13px] leading-5 text-muted-foreground">{t.artist}</Text>
              </View>
              <Text className="text-[13px] text-muted-foreground">{clock(t.duration)}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  )
}
