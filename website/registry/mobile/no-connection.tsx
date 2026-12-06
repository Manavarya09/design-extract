// designlang mobile: No connection.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons and the drawing parts in ./lib/icons.

import * as React from "react"
import { Pressable, Text, View } from "react-native"

import { Circle, Icon, Path, Svg, type IconName } from "./lib/icons"

export type NoConnectionItem = {
  id: string
  title: string
  /** A second line, such as when it was saved. */
  detail: string
  icon?: IconName
}

export type NoConnectionProps = {
  heading?: string
  /** What happened and what still works. */
  body?: string
  retryLabel?: string
  /** The button's words while a check is running. */
  busyLabel?: string
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  onRetry?: () => void
  /** A short line under the button, such as the result of the last check. */
  status?: string
  savedHeading?: string
  /** Things kept on the phone that open without a connection. */
  saved?: NoConnectionItem[]
  onOpen?: (id: string) => void
}

const SAVED: NoConnectionItem[] = [
  { id: "plan", title: "Week 12 training plan", detail: "Saved today at 8:14 am", icon: "calendar" },
  { id: "route", title: "Riverside loop, 8 km", detail: "Map saved on Monday", icon: "pin" },
]

export function NoConnection({
  heading = "You are offline",
  body = "We could not reach Stride. Your saved plans and routes still open, and anything you log will be sent when you are back online.",
  retryLabel = "Try again",
  busyLabel = "Checking the connection",
  busy = false,
  onRetry,
  status,
  savedHeading = "Saved on this phone",
  saved = SAVED,
  onOpen,
}: NoConnectionProps) {
  return (
    <View className="flex-1 bg-background px-6 pt-8">
      <View className="items-center">
        {/* The picture: wifi arcs with a line through them, and a badge for what is kept on the phone. */}
        <View accessibilityRole="image" accessibilityLabel="No connection" className="size-40 items-center justify-center rounded-full bg-muted">
          <Svg viewBox="0 0 96 96" fill="none" className="size-24">
            <Path d="M9.800 39.800A54 54 0 0 1 86.200 39.800" className="stroke-border" strokeWidth={6} strokeLinecap="round" />
            <Path d="M22.500 52.500A36 36 0 0 1 73.500 52.500" className="stroke-muted-foreground" strokeWidth={6} strokeLinecap="round" />
            <Path d="M35.300 65.300A18 18 0 0 1 60.700 65.300" className="stroke-foreground" strokeWidth={6} strokeLinecap="round" />
            <Circle cx={48} cy={79} r={5} className="fill-foreground" />
            <Path d="M20 14L78 86" className="stroke-muted" strokeWidth={12} strokeLinecap="round" />
            <Path d="M20 14L78 86" className="stroke-primary" strokeWidth={6} strokeLinecap="round" />
          </Svg>
          <View className="absolute bottom-0 right-0 size-12 items-center justify-center rounded-full border-4 border-background bg-card">
            <Icon name="download" className="size-5 text-foreground" />
          </View>
        </View>

        <Text accessibilityRole="header" className="mt-7 text-center text-[28px] font-bold leading-9 text-foreground">{heading}</Text>
        <Text className="mt-2 text-center text-base leading-6 text-muted-foreground">{body}</Text>
      </View>

      <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy }} disabled={busy} onPress={onRetry} className="mt-7 h-[52px] flex-row items-center justify-center gap-2 rounded-2xl bg-primary active:opacity-80 disabled:opacity-60">
        {busy ? (
          <View className="flex-row gap-1">
            <View className="size-1.5 rounded-full bg-primary-foreground" />
            <View className="size-1.5 rounded-full bg-primary-foreground opacity-70" />
            <View className="size-1.5 rounded-full bg-primary-foreground opacity-40" />
          </View>
        ) : (
          <Icon name="repeat" className="size-5 text-primary-foreground" />
        )}
        <Text className="text-base font-semibold text-primary-foreground">{busy ? busyLabel : retryLabel}</Text>
      </Pressable>
      <View className="mt-3 min-h-5">
        {status ? <Text accessibilityLiveRegion="polite" className="text-center text-sm leading-5 text-muted-foreground">{status}</Text> : null}
      </View>

      <View className="flex-1" />

      <Text accessibilityRole="header" className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{savedHeading}</Text>
      <View className="mb-6 mt-3 rounded-3xl border border-border bg-card px-4">
        {saved.map((item, index) => (
          <Pressable key={item.id} accessibilityRole="button" accessibilityHint="Opens without a connection" onPress={() => onOpen?.(item.id)} className={index > 0 ? "min-h-[72px] flex-row items-center gap-3 border-t border-border py-3 active:opacity-70" : "min-h-[72px] flex-row items-center gap-3 py-3 active:opacity-70"}>
            <View className="size-11 items-center justify-center rounded-2xl bg-muted">
              <Icon name={item.icon ?? "download"} className="size-5 text-foreground" />
            </View>
            <View className="flex-1">
              <Text numberOfLines={1} className="text-base font-semibold text-foreground">{item.title}</Text>
              <Text numberOfLines={1} className="mt-0.5 text-sm text-muted-foreground">{item.detail}</Text>
            </View>
            <Icon name="chevron-right" className="size-5 text-muted-foreground" />
          </Pressable>
        ))}
      </View>
    </View>
  )
}
