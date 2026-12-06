// designlang mobile: Notifications.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, type IconName } from "./lib/icons"

export type NotificationItem = {
  id: string
  icon: IconName
  title: string
  body?: string
  /** Already worded for the list: "12 min ago", "Yesterday". */
  time: string
  /** Which heading it sits under. */
  when: "today" | "earlier"
  unread?: boolean
  /** An invitation: shows Accept and Decline until it has an answer. */
  request?: boolean
  answer?: "accepted" | "declined"
}

export type NotificationsProps = {
  title?: string
  todayHeading?: string
  earlierHeading?: string
  notifications?: NotificationItem[]
  onMarkAllRead?: () => void
  onOpenNotification?: (id: string) => void
  onAccept?: (id: string) => void
  onDecline?: (id: string) => void
  onSettings?: () => void
}

const NOTIFICATIONS: NotificationItem[] = [
  { id: "1", icon: "users", title: "Priya Raman invited you to Autumn launch", body: "You would join 6 people on this board.", time: "12 min ago", when: "today", unread: true, request: true },
  { id: "2", icon: "chat", title: "Jonas Weber commented on Homepage draft", body: "Looks good. One note on the header spacing.", time: "48 min ago", when: "today", unread: true },
  { id: "3", icon: "download", title: "Your export is ready", body: "Q3 report, 24 pages.", time: "2 hours ago", when: "today", unread: true },
  { id: "4", icon: "card", title: "Invoice 1042 was paid", body: "Alder and Finch paid 1,280.00.", time: "Yesterday", when: "earlier" },
  { id: "5", icon: "calendar", title: "Design review moved", body: "Now Thursday at 10:00, in the Elm room.", time: "Monday", when: "earlier" },
  { id: "6", icon: "shield", title: "New sign in to your account", body: "A laptop in Lisbon, using a passkey.", time: "Monday", when: "earlier" },
  { id: "7", icon: "alert", title: "Storage is 80% full", body: "8.1 of 10 GB used.", time: "Sunday", when: "earlier" },
]

export function Notifications({
  title = "Notifications",
  todayHeading = "Today",
  earlierHeading = "Earlier",
  notifications = NOTIFICATIONS,
  onMarkAllRead,
  onOpenNotification,
  onAccept,
  onDecline,
  onSettings,
}: NotificationsProps) {
  const unread = notifications.filter((n) => n.unread).length
  const groups = [
    { heading: todayHeading, rows: notifications.filter((n) => n.when === "today") },
    { heading: earlierHeading, rows: notifications.filter((n) => n.when === "earlier") },
  ].filter((group) => group.rows.length)

  // The words and the tile, shared by a plain row and the row with buttons.
  const face = (n: NotificationItem) => (
    <>
      <View className={n.unread ? "size-11 items-center justify-center rounded-2xl bg-primary" : "size-11 items-center justify-center rounded-2xl bg-secondary"}>
        <Icon name={n.icon} className={n.unread ? "size-5 text-primary-foreground" : "size-5 text-secondary-foreground"} />
      </View>
      <View className="flex-1">
        <Text className={n.unread ? "text-base font-semibold leading-[22px] text-foreground" : "text-base font-medium leading-[22px] text-foreground"}>{n.title}</Text>
        {n.body ? <Text className="mt-0.5 text-[15px] leading-5 text-muted-foreground">{n.body}</Text> : null}
        <Text className="mt-1 text-[13px] leading-5 text-muted-foreground">{n.time}</Text>
      </View>
      <View className="w-2.5 pt-1.5">
        {n.unread ? <View accessibilityRole="image" accessibilityLabel="Unread" className="size-2.5 rounded-full bg-primary" /> : null}
      </View>
    </>
  )

  return (
    <View className="flex-1 bg-background">
      <View className="px-5 pt-3">
        <View className="flex-row items-center justify-between">
          <Text accessibilityRole="header" className="flex-1 text-[30px] font-bold leading-10 text-foreground">{title}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Notification settings" onPress={onSettings} className="-mr-2 size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="settings" className="size-6 text-foreground" />
          </Pressable>
        </View>
        <View className="flex-row items-center justify-between">
          <Text accessibilityLiveRegion="polite" className="text-[15px] text-muted-foreground">{unread ? `${unread} unread` : "You have read everything"}</Text>
          <Pressable accessibilityRole="button" accessibilityState={{ disabled: !unread }} disabled={!unread} onPress={onMarkAllRead} className="min-h-11 flex-row items-center gap-1.5 active:opacity-70 disabled:opacity-60">
            <Icon name="check" className="size-4 text-foreground" />
            <Text className="text-[15px] font-semibold text-foreground underline">Mark all as read</Text>
          </Pressable>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-8">
        {groups.map((group) => (
          <View key={group.heading} className="pt-2">
            <Text accessibilityRole="header" className="pb-1 pt-2 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{group.heading}</Text>
            {group.rows.map((n, index) => (
              <View key={n.id} className={index ? "border-t border-border" : ""}>
                {n.request ? (
                  <View className="py-3.5">
                    <View className="flex-row gap-3">{face(n)}</View>
                    {n.answer ? (
                      <View className="ml-14 mt-3 flex-row items-center gap-2 self-start rounded-full bg-muted px-3 py-1.5">
                        <Icon name={n.answer === "accepted" ? "check" : "x"} className="size-4 text-foreground" />
                        <Text accessibilityLiveRegion="polite" className="text-sm font-medium text-foreground">{n.answer === "accepted" ? "You accepted" : "You declined"}</Text>
                      </View>
                    ) : (
                      <View className="ml-14 mt-3 flex-row gap-3 pr-5">
                        <Pressable accessibilityRole="button" accessibilityLabel={`Accept: ${n.title}`} onPress={() => onAccept?.(n.id)} className="h-11 flex-1 items-center justify-center rounded-full bg-primary active:opacity-80">
                          <Text className="text-[15px] font-semibold text-primary-foreground">Accept</Text>
                        </Pressable>
                        <Pressable accessibilityRole="button" accessibilityLabel={`Decline: ${n.title}`} onPress={() => onDecline?.(n.id)} className="h-11 flex-1 items-center justify-center rounded-full border border-border bg-card active:bg-muted">
                          <Text className="text-[15px] font-semibold text-foreground">Decline</Text>
                        </Pressable>
                      </View>
                    )}
                  </View>
                ) : (
                  <Pressable accessibilityRole="button" onPress={() => onOpenNotification?.(n.id)} className="flex-row gap-3 py-3.5 active:opacity-70">
                    {face(n)}
                  </Pressable>
                )}
              </View>
            ))}
          </View>
        ))}

        {groups.length ? null : (
          <View className="items-center px-6 pt-20">
            <View className="size-20 items-center justify-center rounded-full bg-muted">
              <Icon name="bell" className="size-9 text-muted-foreground" />
            </View>
            <Text accessibilityRole="header" className="mt-6 text-center text-[22px] font-bold leading-7 text-foreground">Nothing yet</Text>
            <Text className="mt-2 text-center text-base leading-6 text-muted-foreground">Invitations, comments and account notices will show up here.</Text>
          </View>
        )}
      </ScrollView>
    </View>
  )
}
