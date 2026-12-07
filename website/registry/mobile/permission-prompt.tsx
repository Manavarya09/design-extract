// designlang mobile: Permission prompt.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, Text, View } from "react-native"

import { Icon, type IconName } from "./lib/icons"

export type PermissionReason = { icon: IconName; title: string; body: string }

export type PermissionPromptProps = {
  /** The app's name, shown on the drawn notification. */
  appName?: string
  title?: string
  lede?: string
  reasons?: PermissionReason[]
  /** The words on the drawn notification: an example of what the app will send. */
  example?: { title: string; body: string }
  /** Set once the phone's own prompt has been answered yes: the buttons become one Continue button. */
  granted?: boolean
  /** Ask the phone for permission here. Its own prompt comes next. */
  onAllow?: () => void
  onSkip?: () => void
  onContinue?: () => void
}

const REASONS: PermissionReason[] = [
  { icon: "calendar", title: "New and changed bookings", body: "Know the moment a guest books, moves or cancels." },
  { icon: "clock", title: "A nudge before each shift", body: "One summary of the day, an hour before you open." },
  { icon: "moon", title: "Quiet when you are closed", body: "Nothing outside your opening hours, ever." },
]

export function PermissionPrompt({
  appName = "Harbor",
  title = "Stay on top of your bookings",
  lede,
  reasons = REASONS,
  example = { title: "New booking", body: "Table for 4, tonight at 7:30 pm. Priya Raman." },
  granted = false,
  onAllow,
  onSkip,
  onContinue,
}: PermissionPromptProps) {
  return (
    <View className="flex-1 bg-background px-6 pb-3 pt-4">
      {/* The picture: the top of a phone with one notification on it. The words on it are an example, so it is read as one image. */}
      <View accessible accessibilityRole="image" accessibilityLabel={`A phone showing a notification from ${appName}: ${example.title}. ${example.body}`} className="h-[232px] items-center overflow-hidden rounded-3xl bg-muted">
        <View className="mt-7 h-[240px] w-[188px] items-center rounded-3xl border-2 border-border bg-background pt-3">
          <View className="h-4 w-14 rounded-full bg-border" />
          <View className="mt-5 h-2 w-12 rounded-full bg-border" />
          <View className="mt-2 h-6 w-24 rounded-full bg-foreground opacity-80" />
        </View>
        <View className="absolute bottom-7 left-5 right-5 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-3 shadow-lg">
          <View className="size-10 items-center justify-center rounded-[14px] bg-primary">
            <Icon name={granted ? "check" : "bell"} className="size-5 text-primary-foreground" />
          </View>
          <View className="flex-1">
            <View className="flex-row items-center justify-between gap-2">
              <Text numberOfLines={1} className="flex-1 text-sm font-semibold text-foreground">{example.title}</Text>
              <Text className="text-xs text-muted-foreground">now</Text>
            </View>
            <Text numberOfLines={2} className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{example.body}</Text>
          </View>
        </View>
      </View>

      <Text accessibilityRole="header" className="mt-6 text-[28px] font-bold leading-[34px] text-foreground">{title}</Text>
      {lede ? <Text className="mt-2 text-base leading-6 text-muted-foreground">{lede}</Text> : null}

      <View className="mt-5 gap-4">
        {reasons.map((reason) => (
          <View key={reason.title} className="flex-row items-center gap-4">
            <View className="size-11 items-center justify-center rounded-2xl bg-secondary">
              <Icon name={reason.icon} className="size-5 text-secondary-foreground" />
            </View>
            <View className="flex-1">
              <Text className="text-base font-semibold leading-[22px] text-foreground">{reason.title}</Text>
              <Text className="text-sm leading-5 text-muted-foreground">{reason.body}</Text>
            </View>
          </View>
        ))}
      </View>

      <View className="flex-1" />

      {granted ? (
        <View accessibilityLiveRegion="polite" className="gap-1">
          <View className="flex-row items-center justify-center gap-2 pb-2">
            <Icon name="check" className="size-5 text-foreground" />
            <Text className="text-sm font-medium text-foreground">Notifications are on</Text>
          </View>
          <Pressable accessibilityRole="button" onPress={onContinue} className="h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80">
            <Text className="text-base font-semibold text-primary-foreground">Continue</Text>
          </Pressable>
          <Text className="min-h-11 pt-3 text-center text-sm text-muted-foreground">Change this any time in Settings.</Text>
        </View>
      ) : (
        <View className="gap-1">
          <Text className="pb-2 text-center text-sm text-muted-foreground">Change this any time in Settings.</Text>
          <Pressable accessibilityRole="button" onPress={onAllow} className="h-[52px] flex-row items-center justify-center gap-2 rounded-2xl bg-primary active:opacity-80">
            <Icon name="bell" className="size-5 text-primary-foreground" />
            <Text className="text-base font-semibold text-primary-foreground">Allow notifications</Text>
          </Pressable>
          <Pressable accessibilityRole="button" onPress={onSkip} className="min-h-11 items-center justify-center rounded-2xl active:opacity-60">
            <Text className="text-base font-semibold text-foreground">Not now</Text>
          </Pressable>
        </View>
      )}
    </View>
  )
}
