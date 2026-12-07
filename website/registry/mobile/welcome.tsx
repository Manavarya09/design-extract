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

// The pictures: cards in theme colours, laid on the accent panel with some tilt and shadow.
function Line({ className }: { className: string }) {
  return <View className={`rounded-full ${className}`} />
}

function Booking({ time, who, strong = false }: { time: string; who: string; strong?: boolean }) {
  return (
    <View className={strong ? "flex-row items-center gap-3 rounded-2xl bg-foreground p-3" : "flex-row items-center gap-3 rounded-2xl bg-muted p-3"}>
      <View className={strong ? "size-9 items-center justify-center rounded-full bg-background" : "size-9 items-center justify-center rounded-full bg-background"}>
        <Text className="text-[11px] font-bold text-foreground">{who}</Text>
      </View>
      <View className="flex-1 gap-1.5">
        <Line className={strong ? "h-2 w-20 bg-background" : "h-2 w-20 bg-foreground"} />
        <Line className="h-1.5 w-12 bg-muted-foreground" />
      </View>
      <Text className={strong ? "text-xs font-bold text-background" : "text-xs font-bold text-foreground"}>{time}</Text>
    </View>
  )
}

function ScheduleArt() {
  return (
    <View className="w-[244px]">
      <View className="absolute inset-0 rotate-6 rounded-3xl bg-background opacity-40" />
      <View className="gap-2 rounded-3xl bg-background p-3 shadow-2xl">
        <View className="flex-row items-center justify-between px-1 py-1">
          <Text className="text-[13px] font-bold text-foreground">Friday</Text>
          <Text className="text-xs font-medium text-muted-foreground">6 bookings</Text>
        </View>
        <Booking time="12:30" who="AO" />
        <Booking time="13:00" who="TK" strong />
        <Booking time="14:15" who="MR" />
      </View>
      <View className="absolute -bottom-5 -right-6 flex-row items-center gap-1.5 rounded-full bg-foreground px-3 py-2 shadow-xl">
        <Icon name="check" strokeWidth={2.75} className="size-3.5 text-background" />
        <Text className="text-xs font-bold text-background">No clashes</Text>
      </View>
    </View>
  )
}

function RemindersArt() {
  return (
    <View className="w-[252px] gap-2.5">
      {[
        { who: "Harbor", line: "Table for 4 tomorrow at 7:30 pm.", time: "now", tilt: "-rotate-2" },
        { who: "Harbor", line: "Reply 1 to confirm, 2 to cancel.", time: "now", tilt: "rotate-1" },
      ].map((n, i) => (
        <View key={i} className={`flex-row gap-3 rounded-3xl bg-background p-3.5 shadow-xl ${n.tilt}`}>
          <View className="size-9 items-center justify-center rounded-2xl bg-foreground">
            <Icon name="bell" className="size-[18px] text-background" />
          </View>
          <View className="flex-1">
            <View className="flex-row justify-between">
              <Text className="text-[13px] font-bold text-foreground">{n.who}</Text>
              <Text className="text-[11px] text-muted-foreground">{n.time}</Text>
            </View>
            <Text className="text-xs leading-4 text-foreground">{n.line}</Text>
          </View>
        </View>
      ))}
      <View className="self-end rounded-3xl rounded-br-lg bg-foreground px-4 py-2.5 shadow-xl">
        <Text className="text-sm font-bold text-background">1</Text>
      </View>
    </View>
  )
}

function ChartArt() {
  const bars = [0.35, 0.55, 0.42, 0.8, 1, 0.66, 0.3]
  return (
    <View className="w-[244px]">
      <View className="rounded-3xl bg-background p-4 shadow-2xl">
        <Text className="text-xs font-medium text-muted-foreground">Covers this week</Text>
        <Text className="text-[28px] font-bold leading-8 tracking-tight text-foreground">412</Text>
        <View className="mt-3 h-24 flex-row items-end gap-2">
          {bars.map((b, i) => (
            <View key={i} className={i === 4 ? "flex-1 rounded-lg bg-foreground" : "flex-1 rounded-lg bg-muted-foreground opacity-40"} style={{ height: `${b * 100}%` }} />
          ))}
        </View>
        <View className="mt-2 flex-row justify-between">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <Text key={i} className="w-6 text-center text-[10px] font-semibold text-muted-foreground">{d}</Text>
          ))}
        </View>
      </View>
      <View className="absolute -right-6 -top-6 rounded-2xl bg-foreground px-3 py-2 shadow-xl">
        <Text className="text-[10px] font-semibold uppercase tracking-[1px] text-background">No-shows</Text>
        <Text className="text-base font-bold text-background">Down 18%</Text>
      </View>
    </View>
  )
}

const ART = { schedule: ScheduleArt, reminders: RemindersArt, chart: ChartArt }

export function Welcome({ appName = "Harbor", pages = PAGES, initialPage = 0, onPageChange, onGetStarted, onSignIn }: WelcomeProps) {
  const [page, setPage] = React.useState(Math.min(Math.max(initialPage, 0), Math.max(pages.length - 1, 0)))
  const current = pages[page]
  if (!current) return <View className="flex-1 bg-background" />
  const Art = ART[current.art] ?? ScheduleArt
  const go = (next: number) => {
    setPage(next)
    onPageChange?.(next)
  }
  const last = page === pages.length - 1

  return (
    <View className="flex-1 bg-background">
      <View className="mx-3 flex-1 overflow-hidden rounded-[36px] bg-primary">
        <View className="min-h-[60px] flex-row items-center justify-between px-5 pt-4">
          <View className="flex-row items-center gap-2">
            <View className="size-7 items-center justify-center rounded-lg bg-primary-foreground">
              <View className="size-3 rounded-full border-[2.5px] border-primary" />
            </View>
            <Text className="text-[15px] font-bold text-primary-foreground">{appName}</Text>
          </View>
          {!last ? (
            <Pressable accessibilityRole="button" onPress={() => go(pages.length - 1)} className="min-h-11 min-w-11 items-end justify-center active:opacity-70">
              <Text className="text-sm font-semibold text-primary-foreground">Skip</Text>
            </Pressable>
          ) : null}
        </View>
        <View className="flex-1 items-center justify-center" accessibilityElementsHidden={!current.imageLabel} importantForAccessibility={current.imageLabel ? "auto" : "no-hide-descendants"}>
          {current.image ? (
            <Image source={{ uri: current.image }} accessibilityLabel={current.imageLabel} className="h-[78%] w-[78%] rounded-3xl" />
          ) : (
            <Art />
          )}
        </View>
      </View>

      <View className="px-6 pb-2 pt-6">
        <View className="flex-row items-center gap-1.5" accessibilityLabel={`Page ${page + 1} of ${pages.length}`}>
          {pages.map((_, i) => (
            <View key={i} className={i === page ? "h-1.5 w-6 rounded-full bg-foreground" : "h-1.5 w-1.5 rounded-full bg-border"} />
          ))}
        </View>
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" className="mt-4 text-[34px] font-bold leading-[38px] tracking-tight text-foreground">{current.title}</Text>
        <Text className="mt-3 text-base leading-6 text-muted-foreground">{current.body}</Text>

        <View className="mt-6 flex-row items-center gap-3">
          {page > 0 ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Previous page" onPress={() => go(page - 1)} className="size-14 items-center justify-center rounded-full border border-border active:bg-muted">
              <Icon name="arrow-left" className="size-5 text-foreground" />
            </Pressable>
          ) : null}
          <Pressable accessibilityRole="button" onPress={last ? onGetStarted : () => go(page + 1)} className="h-14 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-foreground active:opacity-80">
            <Text className="text-base font-semibold text-background">{last ? "Get started" : "Next"}</Text>
            <Icon name="arrow-right" strokeWidth={2} className="size-5 text-background" />
          </Pressable>
        </View>
        <Pressable accessibilityRole="link" onPress={onSignIn} className="mt-2 min-h-11 items-center justify-center active:opacity-70">
          <Text className="text-sm text-muted-foreground">
            Have an account? <Text className="font-semibold text-foreground underline">Sign in</Text>
          </Text>
        </Pressable>
      </View>
    </View>
  )
}
