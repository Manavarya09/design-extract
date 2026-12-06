// designlang mobile: Welcome.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Image, Pressable, Text, View } from "react-native"

import { Icon } from "./lib/icons"

export type WelcomePage = {
  title: string
  body: string
  /** Which drawn picture goes with this page. */
  art: "schedule" | "reminders" | "chart"
  /** The address of a photograph to show in place of the drawing. */
  image?: string
  /** What the photograph shows, for screen readers. Left out, the photograph is treated as decoration, as the drawing is. */
  imageLabel?: string
}

export type WelcomeProps = {
  /** The app's name, shown beside the mark. */
  appName?: string
  pages?: WelcomePage[]
  /** The page shown first, counted from 0. */
  initialPage?: number
  onPageChange?: (page: number) => void
  onGetStarted?: () => void
  onSignIn?: () => void
}

const PAGES: WelcomePage[] = [
  { title: "Every booking in one place", body: "Tables, classes and call-backs sit on one day view, so nothing gets double booked.", art: "schedule" },
  { title: "Reminders send themselves", body: "Guests get a text the day before. You hear about it only when someone cancels.", art: "reminders" },
  { title: "See how the week went", body: "Busy hours, no-shows and regulars, added up every Sunday night.", art: "chart" },
]

// The pictures are Views in theme colours, so they take on the brand.
function Bar({ className }: { className: string }) {
  return <View className={`rounded-full ${className}`} />
}

function ScheduleArt() {
  return (
    <View className="w-[236px]">
      <View className="absolute inset-0 -rotate-6 rounded-3xl bg-border" />
      <View className="gap-2 rounded-3xl border border-border bg-card p-3">
        <View className="flex-row items-center justify-between px-1 pb-1 pt-1">
          <Bar className="h-2.5 w-20 bg-foreground" />
          <Bar className="h-2.5 w-8 bg-border" />
        </View>
        <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-background p-3">
          <View className="size-9 rounded-full bg-border" />
          <View className="flex-1 gap-2">
            <Bar className="h-2.5 w-24 bg-foreground opacity-70" />
            <Bar className="h-2 w-14 bg-border" />
          </View>
        </View>
        <View className="flex-row items-center gap-3 rounded-2xl bg-primary p-3">
          <View className="size-9 rounded-full bg-primary-foreground opacity-90" />
          <View className="flex-1 gap-2">
            <Bar className="h-2.5 w-28 bg-primary-foreground" />
            <Bar className="h-2 w-16 bg-primary-foreground opacity-60" />
          </View>
          <Icon name="check" className="size-5 text-primary-foreground" />
        </View>
        <View className="flex-row items-center gap-3 rounded-2xl border border-border bg-background p-3">
          <View className="size-9 rounded-full bg-border" />
          <View className="flex-1 gap-2">
            <Bar className="h-2.5 w-20 bg-foreground opacity-70" />
            <Bar className="h-2 w-24 bg-border" />
          </View>
        </View>
      </View>
    </View>
  )
}

function RemindersArt() {
  return (
    <View className="w-[244px] gap-3">
      <View className="w-[200px] flex-row items-center gap-3 self-end rounded-2xl border border-border bg-card p-3 opacity-70">
        <View className="size-9 items-center justify-center rounded-full bg-secondary">
          <Icon name="clock" className="size-5 text-secondary-foreground" />
        </View>
        <View className="flex-1 gap-2">
          <Bar className="h-2.5 w-20 bg-foreground opacity-70" />
          <Bar className="h-2 w-28 bg-border" />
        </View>
      </View>
      <View className="flex-row items-center gap-3 rounded-3xl border border-border bg-card p-4">
        <View className="size-11 items-center justify-center rounded-2xl bg-primary">
          <Icon name="bell" className="size-6 text-primary-foreground" />
        </View>
        <View className="flex-1 gap-2">
          <Bar className="h-3 w-28 bg-foreground" />
          <Bar className="h-2 w-36 bg-border" />
          <Bar className="h-2 w-20 bg-border" />
        </View>
      </View>
      <View className="w-[200px] flex-row items-center gap-3 self-start rounded-2xl border border-border bg-card p-3 opacity-70">
        <View className="size-9 items-center justify-center rounded-full bg-secondary">
          <Icon name="chat" className="size-5 text-secondary-foreground" />
        </View>
        <View className="flex-1 gap-2">
          <Bar className="h-2.5 w-24 bg-foreground opacity-70" />
          <Bar className="h-2 w-16 bg-border" />
        </View>
      </View>
    </View>
  )
}

const HEIGHTS = [38, 56, 44, 72, 60, 104, 82]

function ChartArt() {
  return (
    <View className="w-[236px]">
      <View className="rounded-3xl border border-border bg-card p-4">
        <View className="flex-row items-start justify-between">
          <View className="gap-2">
            <Bar className="h-2 w-16 bg-border" />
            <Bar className="h-4 w-24 bg-foreground" />
          </View>
          <View className="h-7 flex-row items-center gap-1 rounded-full bg-primary px-2">
            <Icon name="arrow-up-right" className="size-4 text-primary-foreground" />
            <Bar className="h-2 w-5 bg-primary-foreground" />
          </View>
        </View>
        <View className="mt-4 h-[104px] flex-row items-end gap-2 border-b border-border">
          {HEIGHTS.map((height, i) => (
            <View key={i} style={{ height }} className={`flex-1 rounded-t-lg ${i === 5 ? "bg-primary" : "bg-border"}`} />
          ))}
        </View>
        <View className="mt-2 flex-row gap-2">
          {HEIGHTS.map((_, i) => (
            <View key={i} className="flex-1 items-center">
              <View className={`size-1.5 rounded-full ${i === 5 ? "bg-primary" : "bg-border"}`} />
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}

export function Welcome({
  appName = "Harbor",
  pages = PAGES,
  initialPage = 0,
  onPageChange,
  onGetStarted,
  onSignIn,
}: WelcomeProps) {
  const [page, setPage] = React.useState(Math.min(Math.max(initialPage, 0), pages.length - 1))
  const current = pages[page]
  const atStart = page === 0
  const atEnd = page === pages.length - 1

  const go = (next: number) => {
    setPage(next)
    onPageChange?.(next)
  }

  return (
    <View className="flex-1 bg-background px-6 pb-3 pt-4">
      <View className="flex-row items-center gap-3">
        <View accessibilityRole="image" accessibilityLabel={appName} className="size-9 items-center justify-center rounded-[14px] bg-primary">
          <View className="size-3 rounded-full border-[3px] border-primary-foreground" />
        </View>
        <Text className="text-lg font-semibold text-foreground">{appName}</Text>
      </View>

      {/* The picture is decoration unless a photograph comes with a description: the words under it say the same thing. */}
      <View accessibilityElementsHidden={!(current.image && current.imageLabel)} importantForAccessibility={current.image && current.imageLabel ? "auto" : "no-hide-descendants"} className="mt-4 flex-1 items-center justify-center overflow-hidden rounded-3xl bg-muted">
        {current.image ? (
          <Image key={current.image} source={{ uri: current.image }} accessibilityLabel={current.imageLabel} className="h-full w-full rounded-3xl" />
        ) : current.art === "schedule" ? <ScheduleArt /> : current.art === "reminders" ? <RemindersArt /> : <ChartArt />}
      </View>

      <View accessibilityLiveRegion="polite" className="mt-6 min-h-[92px]">
        <Text accessibilityRole="header" className="text-[28px] font-bold leading-[34px] text-foreground">{current.title}</Text>
        <Text className="mt-2 text-base leading-6 text-muted-foreground">{current.body}</Text>
      </View>

      <View className="mt-3 flex-row items-center justify-between">
        <View accessibilityRole="text" accessibilityLabel={`Page ${page + 1} of ${pages.length}`} className="flex-row items-center gap-2">
          {pages.map((p, i) => (
            <View key={p.title} className={i === page ? "h-2 w-6 rounded-full bg-primary" : "size-2 rounded-full bg-border"} />
          ))}
        </View>
        <View className="flex-row gap-2">
          <Pressable accessibilityRole="button" accessibilityLabel="Previous page" accessibilityState={{ disabled: atStart }} disabled={atStart} onPress={() => go(page - 1)} className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-muted disabled:opacity-40">
            <Icon name="chevron-left" className="size-5 text-foreground" />
          </Pressable>
          <Pressable accessibilityRole="button" accessibilityLabel="Next page" accessibilityState={{ disabled: atEnd }} disabled={atEnd} onPress={() => go(page + 1)} className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-muted disabled:opacity-40">
            <Icon name="chevron-right" className="size-5 text-foreground" />
          </Pressable>
        </View>
      </View>

      <Pressable accessibilityRole="button" onPress={onGetStarted} className="mt-4 h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80">
        <Text className="text-base font-semibold text-primary-foreground">Get started</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={onSignIn} className="mt-1 min-h-11 items-center justify-center rounded-2xl active:opacity-60">
        <Text className="text-base font-semibold text-foreground">I already have an account</Text>
      </Pressable>
    </View>
  )
}
