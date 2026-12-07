// designlang mobile: Empty state.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, Text, View } from "react-native"

import { Icon, type IconName } from "./lib/icons"

export type EmptyStateTab = { id: string; label: string; icon: IconName }

export type EmptyStateProps = {
  /** The large title in the header: the name of the tab that is open. */
  screenTitle?: string
  /** The icon drawn on the front card of the picture. */
  icon?: IconName
  heading?: string
  /** One sentence saying what will appear here and how to start. */
  body?: string
  actionLabel?: string
  onAction?: () => void
  /** The quieter second way in. Leave out to hide the link. */
  linkLabel?: string
  onLink?: () => void
  tabs?: EmptyStateTab[]
  /** The id of the tab that is open. */
  activeTab?: string
  onTabPress?: (id: string) => void
}

const TABS: EmptyStateTab[] = [
  { id: "trips", label: "Trips", icon: "compass" },
  { id: "saved", label: "Saved", icon: "bookmark" },
  { id: "inbox", label: "Inbox", icon: "chat" },
  { id: "you", label: "You", icon: "user" },
]

export function EmptyState({
  screenTitle = "Trips",
  icon = "compass",
  heading = "No trips yet",
  body = "Plan your first trip and its days, places and tickets will be kept here.",
  actionLabel = "Plan a trip",
  onAction,
  linkLabel = "Import a booking from email",
  onLink,
  tabs = TABS,
  activeTab = "trips",
  onTabPress,
}: EmptyStateProps) {
  return (
    <View className="flex-1 bg-background">
      <View className="px-6 pb-3 pt-4">
        <Text accessibilityRole="header" className="text-[32px] font-bold leading-10 text-foreground">{screenTitle}</Text>
      </View>

      <View className="flex-1 items-center justify-center px-8 pb-6">
        {/* The picture: two tilted cards on a disc, with a plus badge. Decoration only. */}
        <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="size-48">
          <View className="absolute inset-2 rounded-full bg-muted" />
          <View className="absolute bottom-40 left-3 size-3 rounded-full bg-primary" />
          <View className="absolute bottom-36 right-5 size-4 rounded-full border-2 border-border" />
          <View className="absolute bottom-11 left-8 h-[116px] w-24 -rotate-12 rounded-2xl border border-border bg-background" />
          <View className="absolute bottom-8 left-14 h-[116px] w-24 rotate-6 items-center justify-center gap-2 rounded-2xl border border-border bg-card">
            <View className="size-14 items-center justify-center rounded-2xl bg-muted">
              <Icon name={icon} className="size-8 text-primary" />
            </View>
            <View className="mt-1 h-1.5 w-12 rounded-full bg-border" />
            <View className="h-1.5 w-8 rounded-full bg-border" />
          </View>
          <View className="absolute bottom-4 right-6 size-12 items-center justify-center rounded-full border-4 border-background bg-primary">
            <Icon name="plus" className="size-5 text-primary-foreground" strokeWidth={2.25} />
          </View>
        </View>

        <Text accessibilityRole="header" className="mt-8 text-center text-2xl font-bold leading-8 text-foreground">{heading}</Text>
        <Text className="mt-2 text-center text-base leading-6 text-muted-foreground">{body}</Text>

        <Pressable accessibilityRole="button" onPress={onAction} className="mt-8 h-[52px] flex-row items-center justify-center gap-2 self-stretch rounded-2xl bg-primary active:opacity-80">
          <Icon name="plus" className="size-5 text-primary-foreground" strokeWidth={2} />
          <Text className="text-base font-semibold text-primary-foreground">{actionLabel}</Text>
        </Pressable>
        {linkLabel ? (
          <Pressable accessibilityRole="link" onPress={onLink} className="mt-2 min-h-11 justify-center px-3 active:opacity-60">
            <Text className="text-[15px] font-medium text-foreground underline">{linkLabel}</Text>
          </Pressable>
        ) : null}
      </View>

      <View accessibilityRole="tablist" className="flex-row border-t border-border bg-card px-2 pb-2 pt-1">
        {tabs.map((tab) => {
          const on = tab.id === activeTab
          return (
            <Pressable key={tab.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onTabPress?.(tab.id)} className="min-h-14 flex-1 items-center justify-center gap-1 rounded-2xl active:bg-muted">
              <Icon name={tab.icon} className={on ? "size-6 text-primary" : "size-6 text-muted-foreground"} strokeWidth={on ? 2.1 : 1.75} />
              <Text className={on ? "text-xs font-semibold text-foreground" : "text-xs font-medium text-muted-foreground"}>{tab.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
