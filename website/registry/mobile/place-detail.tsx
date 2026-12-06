// designlang mobile: Place detail.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the drawn map.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"
import type { IconName } from "./lib/icons"

export type PlaceHours = { day: string; hours: string }

export type PlaceReview = {
  name: string
  /** Shown in the round mark. Made from the name when left out. */
  initials?: string
  /** Whole stars, 1 to 5. */
  rating: number
  date: string
  text: string
}

export type PlacePhoto = {
  /** The address of the photograph. */
  image: string
  /** What it shows, for screen readers. */
  label: string
}

export type PlaceDetailProps = {
  name?: string
  /** Photographs of the place, shown as a strip that scrolls sideways. Left out, there is no strip. */
  photos?: PlacePhoto[]
  onOpenPhoto?: (index: number) => void
  /** What kind of place it is, and how far away. */
  kind?: string
  address?: string
  rating?: number
  reviewCount?: number
  open?: boolean
  /** What comes after "Open now" or "Closed", such as when that changes. */
  openLine?: string
  hours?: PlaceHours[]
  /** The day in `hours` to mark as today. */
  today?: string
  reviews?: PlaceReview[]
  defaultSaved?: boolean
  defaultHoursOpen?: boolean
  onSavedChange?: (saved: boolean) => void
  onDirections?: () => void
  onCall?: () => void
  onShare?: () => void
  onBack?: () => void
  onSeeAllReviews?: () => void
}

const HOURS: PlaceHours[] = [
  { day: "Monday", hours: "7 am to 6 pm" },
  { day: "Tuesday", hours: "7 am to 6 pm" },
  { day: "Wednesday", hours: "7 am to 6 pm" },
  { day: "Thursday", hours: "7 am to 8 pm" },
  { day: "Friday", hours: "7 am to 8 pm" },
  { day: "Saturday", hours: "8 am to 8 pm" },
  { day: "Sunday", hours: "8 am to 4 pm" },
]

const REVIEWS: PlaceReview[] = [
  { name: "Tomas Reyes", rating: 5, date: "2 days ago", text: "The best flat white on this side of the river, and they do not rush you off the window seats." },
  { name: "Priya Nair", rating: 4, date: "Last week", text: "Good pastries and quick service before nine. It gets loud after lunch, so bring headphones if you plan to work." },
]

// The map tile: streets, a river, a park and the pin.
function MapTile() {
  return (
    <Svg viewBox="0 0 372 236" preserveAspectRatio="xMidYMid slice" className="h-full w-full" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M-10 26C70 58 150 -6 236 34s110-14 150 12" fill="none" strokeWidth="22" className="stroke-primary" opacity="0.22" />
      <Rect x="212" y="128" width="62" height="44" rx="10" className="fill-foreground" opacity="0.1" />
      <Rect x="24" y="96" width="56" height="30" rx="6" className="fill-card" />
      <Rect x="24" y="140" width="52" height="34" rx="6" className="fill-card" />
      <Rect x="118" y="118" width="58" height="40" rx="6" className="fill-card" />
      <Rect x="300" y="132" width="60" height="32" rx="6" className="fill-card" />
      <Rect x="134" y="196" width="48" height="34" rx="6" className="fill-card" />
      <Rect x="308" y="56" width="52" height="40" rx="6" className="fill-card" />
      <Path d="M-10 70l392 40" fill="none" strokeWidth="16" className="stroke-background" />
      <Path d="M112-10L86 250" fill="none" strokeWidth="12" className="stroke-background" />
      <Path d="M268-10l24 260" fill="none" strokeWidth="12" className="stroke-background" />
      <Path d="M-10 188l392-8" fill="none" strokeWidth="9" className="stroke-background" />
      <Path d="M190 90l12 160" fill="none" strokeWidth="7" className="stroke-background" />
      <Path d="M92 196c40-30 70-60 94-98" fill="none" strokeWidth="3" strokeLinecap="round" strokeDasharray="1 7" className="stroke-primary" />
      <Circle cx="92" cy="196" r="6" strokeWidth="3" className="fill-background stroke-primary" />
      <Circle cx="186" cy="100" r="30" className="fill-primary" opacity="0.18" />
      <Path d="M186 102c-10-10-17-18-17-28a17 17 0 0 1 34 0c0 10-7 18-17 28z" strokeWidth="2" className="fill-primary stroke-background" />
      <Circle cx="186" cy="74" r="6" className="fill-background" />
    </Svg>
  )
}

function Stars({ rating }: { rating: number }) {
  return (
    <View accessibilityRole="image" accessibilityLabel={`${rating} out of 5 stars`} className="flex-row gap-0.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <Icon key={n} name="star" filled={n <= rating} className={n <= rating ? "size-3.5 text-primary" : "size-3.5 text-muted-foreground"} />
      ))}
    </View>
  )
}

export function PlaceDetail({
  name = "Fernhill Coffee",
  kind = "Cafe · 6 min walk",
  address = "14 Quarry Lane, Eastbank",
  rating = 4.6,
  reviewCount = 328,
  open = true,
  openLine = "Closes at 8 pm",
  hours = HOURS,
  today = "Thursday",
  reviews = REVIEWS,
  photos = [],
  onOpenPhoto,
  defaultSaved = false,
  defaultHoursOpen = false,
  onSavedChange,
  onDirections,
  onCall,
  onShare,
  onBack,
  onSeeAllReviews,
}: PlaceDetailProps) {
  const [saved, setSaved] = React.useState(defaultSaved)
  const [hoursOpen, setHoursOpen] = React.useState(defaultHoursOpen)
  const todayHours = hours.find((h) => h.day === today)?.hours

  const flip = () => {
    setSaved(!saved)
    onSavedChange?.(!saved)
  }

  const actions: { label: string; icon: IconName; hint?: string; filled?: boolean; onPress?: () => void }[] = [
    { label: "Call", icon: "phone", onPress: onCall },
    { label: saved ? "Saved" : "Save", icon: "bookmark", filled: saved, hint: saved ? "Remove from saved places" : "Save this place", onPress: flip },
    { label: "Share", icon: "share", onPress: onShare },
  ]

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="pb-8">
        <View className="h-[216px] bg-muted">
          <View className="absolute inset-0">
            <MapTile />
          </View>
          <View className="px-4 pt-2">
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
              <Icon name="chevron-left" className="size-5 text-foreground" />
            </Pressable>
          </View>
        </View>

        <View className="px-6 pt-5">
          <Text accessibilityRole="header" className="text-[30px] font-bold leading-9 text-foreground">{name}</Text>
          <Text className="mt-1 text-[15px] leading-5 text-muted-foreground">{kind}</Text>
          <View className="mt-3 flex-row items-center gap-1.5">
            <Icon name="star" filled className="size-4 text-primary" />
            <Text className="text-[15px] font-semibold text-foreground">{rating.toFixed(1)}</Text>
            <Text className="text-[15px] text-muted-foreground">({reviewCount} reviews)</Text>
          </View>
          <View className="mt-2 flex-row items-center gap-2">
            <View className={open ? "size-2 rounded-full bg-primary" : "size-2 rounded-full bg-muted-foreground"} />
            <Text className="text-[15px] font-semibold text-foreground">{open ? "Open now" : "Closed"}</Text>
            <Text className="flex-1 text-[15px] text-muted-foreground" numberOfLines={1}>{openLine}</Text>
          </View>

          <View className="mt-5 flex-row gap-2">
            <Pressable accessibilityRole="button" onPress={onDirections} className="h-[68px] flex-1 items-center justify-center gap-1 rounded-2xl bg-primary active:opacity-80">
              <Icon name="arrow-up-right" className="size-5 text-primary-foreground" />
              <Text className="text-[13px] font-semibold text-primary-foreground">Directions</Text>
            </Pressable>
            {actions.map((a) => (
              <Pressable key={a.icon} accessibilityRole="button" accessibilityLabel={a.hint} onPress={a.onPress} className="h-[68px] flex-1 items-center justify-center gap-1 rounded-2xl bg-muted active:opacity-70">
                <Icon name={a.icon} filled={a.filled} className={a.filled ? "size-5 text-primary" : "size-5 text-foreground"} />
                <Text className="text-[13px] font-semibold text-foreground">{a.label}</Text>
              </Pressable>
            ))}
          </View>

          {photos.length > 0 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-6 mt-5" contentContainerClassName="gap-2 px-6">
              {photos.map((p, i) => (
                <Pressable key={p.image} accessibilityRole="imagebutton" accessibilityLabel={`Photo ${i + 1} of ${photos.length}: ${p.label}`} onPress={() => onOpenPhoto?.(i)} className="active:opacity-70">
                  <Image source={{ uri: p.image }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className={i === 0 ? "h-[132px] w-[196px] rounded-2xl" : "h-[132px] w-[132px] rounded-2xl"} />
                </Pressable>
              ))}
            </ScrollView>
          ) : null}

          <View className="mt-5 rounded-2xl border border-border bg-card">
            <View className="flex-row items-center gap-3 px-4 py-3">
              <Icon name="pin" className="size-5 text-muted-foreground" />
              <Text className="flex-1 text-[15px] leading-5 text-foreground">{address}</Text>
            </View>
            <View className="mx-4 h-px bg-border" />
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: hoursOpen }} onPress={() => setHoursOpen(!hoursOpen)} className="min-h-[52px] flex-row items-center gap-3 px-4 py-2 active:opacity-70">
              <Icon name="clock" className="size-5 text-muted-foreground" />
              <View className="flex-1">
                <Text className="text-[15px] font-medium leading-5 text-foreground">Opening hours</Text>
                {!hoursOpen && todayHours ? <Text className="text-[13px] leading-5 text-muted-foreground">Today, {todayHours}</Text> : null}
              </View>
              <Icon name={hoursOpen ? "chevron-up" : "chevron-down"} className="size-5 text-muted-foreground" />
            </Pressable>
            {hoursOpen ? (
              <View className="gap-2.5 pb-4 pl-12 pr-4">
                {hours.map((h) => {
                  const now = h.day === today
                  return (
                    <View key={h.day} className="flex-row items-center justify-between">
                      <Text className={now ? "text-sm font-semibold text-foreground" : "text-sm text-muted-foreground"}>{h.day}{now ? " (today)" : ""}</Text>
                      <Text className={now ? "text-sm font-semibold text-foreground" : "text-sm text-muted-foreground"}>{h.hours}</Text>
                    </View>
                  )
                })}
              </View>
            ) : null}
          </View>

          <View className="mt-6 flex-row items-center justify-between">
            <Text accessibilityRole="header" className="text-xl font-bold text-foreground">Reviews</Text>
            <Pressable accessibilityRole="link" onPress={onSeeAllReviews} className="min-h-11 min-w-11 items-end justify-center active:opacity-60">
              <Text className="text-sm font-semibold text-foreground underline">See all {reviewCount}</Text>
            </Pressable>
          </View>
          <View className="mt-1 gap-3">
            {reviews.map((r) => (
              <View key={r.name} className="rounded-2xl bg-muted p-4">
                <View className="flex-row items-center gap-3">
                  <View className="size-10 items-center justify-center rounded-full bg-primary">
                    <Text className="text-[13px] font-semibold text-primary-foreground">{r.initials ?? r.name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</Text>
                  </View>
                  <View className="flex-1 gap-0.5">
                    <Text className="text-[15px] font-semibold text-foreground">{r.name}</Text>
                    <View className="flex-row items-center gap-2">
                      <Stars rating={r.rating} />
                      <Text className="text-xs text-muted-foreground">{r.date}</Text>
                    </View>
                  </View>
                </View>
                <Text className="mt-3 text-[15px] leading-[22px] text-foreground">{r.text}</Text>
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
