// designlang mobile: Article.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the drawn picture.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type ArticleProps = {
  category?: string
  title?: string
  author?: string
  /** Shown in the round mark beside the author. Made from the name when left out. */
  initials?: string
  date?: string
  readTime?: string
  /** The address of the lead photograph. With none, the drawn picture is shown. */
  image?: string
  /** What the photograph shows, for screen readers. The caption is used when left out. */
  imageLabel?: string
  /** Any other content for the lead picture's box, when there is no photograph. */
  picture?: React.ReactNode
  caption?: string
  paragraphs?: string[]
  /** A line from the piece, set large. Leave out for none. */
  quote?: string
  /** How many paragraphs come before the quote. */
  quoteAfter?: number
  /** The body size when the screen opens: 0 small, 1 medium, 2 large. */
  defaultTextStep?: 0 | 1 | 2
  defaultBookmarked?: boolean
  onBookmarkChange?: (bookmarked: boolean) => void
  onBack?: () => void
  onShare?: () => void
}

// One entry per text size step.
const BODY = ["text-[15px] leading-6", "text-[17px] leading-7", "text-[20px] leading-8"]
const QUOTE = ["text-[20px] leading-7", "text-[22px] leading-8", "text-[25px] leading-9"]
const STEP_NAMES = ["Small text", "Medium text", "Large text"]

const PARAGRAPHS = [
  "The 21:40 from Marlow Cross leaves without ceremony. A guard checks the last door, the platform lights slide past the window, and forty people who have never met settle in to cross a country in their sleep.",
  "Ten years ago this route was a line in a closure notice. Tonight every berth is taken, and the waiting list for the summer runs to several thousand names.",
  "Part of the appeal is simple arithmetic. A berth costs less than a flight and a hotel, and you arrive in the middle of the city at seven with the day still ahead of you.",
  "The rest is harder to put a number on. Nobody on board is in a hurry. The dining car closes at eleven, the corridor empties, and the only sound left is the track.",
]

// The lead picture: a train crossing a viaduct under the moon.
function NightTrain() {
  const arches = [0, 1, 2, 3, 4, 5]
  const cars = [34, 96, 158]
  return (
    <Svg viewBox="0 0 324 196" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx="258" cy="46" r="21" className="fill-card stroke-border" strokeWidth="1.5" />
      <Circle cx="60" cy="34" r="1.8" className="fill-foreground" opacity="0.45" />
      <Circle cx="132" cy="22" r="1.4" className="fill-foreground" opacity="0.45" />
      <Circle cx="186" cy="52" r="1.6" className="fill-foreground" opacity="0.45" />
      <Circle cx="24" cy="70" r="1.4" className="fill-foreground" opacity="0.45" />
      <Path d="M0 150C56 96 112 104 170 132s112-34 154-12v76H0z" className="fill-foreground" opacity="0.12" />
      {cars.map((x) => (
        <React.Fragment key={x}>
          <Rect x={x} y="96" width="58" height="22" rx="5" className="fill-foreground" />
          <Rect x={x + 7} y="101" width="10" height="8" rx="2" className="fill-card" />
          <Rect x={x + 24} y="101" width="10" height="8" rx="2" className="fill-card" />
          <Rect x={x + 41} y="101" width="10" height="8" rx="2" className="fill-card" />
        </React.Fragment>
      ))}
      <Path d="M220 96h44c12 0 20 10 22 22h-66z" className="fill-foreground" />
      <Path d="M262 101h6c5 0 8 4 10 8h-16z" className="fill-card" />
      <Rect x="228" y="101" width="10" height="8" rx="2" className="fill-card" />
      <Rect x="245" y="101" width="10" height="8" rx="2" className="fill-card" />
      <Rect x="0" y="118" width="324" height="7" className="fill-primary" />
      {arches.map((i) => (
        <Path key={i} d={`M${i * 60 - 18} 125h60v70h-9v-36a21 21 0 0 0-42 0v36h-9z`} className="fill-primary" />
      ))}
      <Path d="M0 196v-20c70-14 190 12 324-10v30z" className="fill-foreground" opacity="0.28" />
    </Svg>
  )
}

export function Article({
  category = "Travel",
  title = "The quiet return of the night train",
  author = "Ines Okafor",
  initials,
  date = "4 December",
  readTime = "6 min read",
  image,
  imageLabel,
  picture,
  caption = "The northbound sleeper on the Aldry viaduct.",
  paragraphs = PARAGRAPHS,
  quote = "You get on in one country, fall asleep, and the border is something that happened while you were dreaming.",
  quoteAfter = 2,
  defaultTextStep = 1,
  defaultBookmarked = false,
  onBookmarkChange,
  onBack,
  onShare,
}: ArticleProps) {
  const [step, setStep] = React.useState<number>(defaultTextStep)
  const [bookmarked, setBookmarked] = React.useState(defaultBookmarked)
  const mark = initials ?? author.split(" ").map((w) => w[0]).slice(0, 2).join("")

  const flip = () => {
    setBookmarked(!bookmarked)
    onBookmarkChange?.(!bookmarked)
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-1 border-b border-border px-3 py-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <View className="flex-1" />
        <View accessibilityLabel={STEP_NAMES[step]} accessibilityLiveRegion="polite" className="flex-row items-center rounded-full bg-muted">
          <Pressable accessibilityRole="button" accessibilityLabel="Smaller text" accessibilityState={{ disabled: step === 0 }} disabled={step === 0} onPress={() => setStep(step - 1)} className="h-11 w-12 items-center justify-center rounded-full active:opacity-70 disabled:opacity-60">
            <Text className="text-[13px] font-semibold text-foreground">A-</Text>
          </Pressable>
          <View className="h-5 w-px bg-border" />
          <Pressable accessibilityRole="button" accessibilityLabel="Larger text" accessibilityState={{ disabled: step === 2 }} disabled={step === 2} onPress={() => setStep(step + 1)} className="h-11 w-12 items-center justify-center rounded-full active:opacity-70 disabled:opacity-60">
            <Text className="text-[18px] font-semibold text-foreground">A+</Text>
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={bookmarked ? "Remove the bookmark" : "Bookmark this article"} onPress={flip} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="bookmark" filled={bookmarked} className={bookmarked ? "size-6 text-primary" : "size-6 text-foreground"} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel="Share" onPress={onShare} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="share" className="size-6 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-6 pb-10 pt-6">
        <View className="flex-row items-center gap-2">
          <View className="size-2 rounded-full bg-primary" />
          <Text className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{category}</Text>
        </View>
        <Text accessibilityRole="header" className="mt-3 text-[32px] font-bold leading-10 text-foreground">{title}</Text>

        <View className="mt-5 flex-row items-center gap-3">
          <View className="size-11 items-center justify-center rounded-full bg-secondary">
            <Text className="text-sm font-semibold text-secondary-foreground">{mark}</Text>
          </View>
          <View className="flex-1">
            <Text className="text-[15px] font-semibold text-foreground">{author}</Text>
            <Text className="mt-0.5 text-[13px] text-muted-foreground">{date} · {readTime}</Text>
          </View>
        </View>

        {image ? (
          <Image source={{ uri: image }} accessibilityLabel={imageLabel ?? caption} className="mt-6 h-[216px] w-full rounded-3xl bg-muted" />
        ) : (
          <View accessibilityRole="image" accessibilityLabel={caption} className="mt-6 h-[196px] overflow-hidden rounded-3xl bg-muted">
            {picture ?? <NightTrain />}
          </View>
        )}
        <Text className="mt-2 text-[13px] leading-5 text-muted-foreground">{caption}</Text>

        <View className="mt-6 gap-5">
          {paragraphs.map((text, i) => (
            <React.Fragment key={i}>
              {quote && i === quoteAfter ? (
                <View className="my-1 border-l-4 border-primary pl-5">
                  <Text className={`font-semibold text-foreground ${QUOTE[step]}`}>{quote}</Text>
                </View>
              ) : null}
              <Text className={`text-foreground ${BODY[step]}`}>{text}</Text>
            </React.Fragment>
          ))}
        </View>
      </ScrollView>
    </View>
  )
}
