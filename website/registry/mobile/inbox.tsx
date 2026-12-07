// designlang mobile: Inbox.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"

export type InboxMessage = {
  id: string
  sender: string
  subject: string
  /** The first words of the message. One line is shown. */
  preview: string
  /** Already worded for the list: "9:41", "Yesterday", "Mon". */
  time: string
  unread?: boolean
  flagged?: boolean
}

export type InboxProps = {
  title?: string
  /** The account the mail belongs to, shown small above the title. */
  account?: string
  messages?: InboxMessage[]
  onOpenMessage?: (id: string) => void
  /** Called with the message and the flag it should now have. */
  onFlagMessage?: (id: string, flagged: boolean) => void
  onCompose?: () => void
  onSearch?: () => void
}

const MESSAGES: InboxMessage[] = [
  { id: "1", sender: "Amara Osei", subject: "Lease renewal, signed copy", preview: "Hi, the signed copy is attached. Could you confirm the start date before Friday?", time: "9:41", unread: true, flagged: true },
  { id: "2", sender: "Fernhill Studio", subject: "Your proofs are ready", preview: "All 24 photographs from the session are ready to review in your gallery.", time: "8:15", unread: true },
  { id: "3", sender: "Jonas Weber", subject: "Thursday dinner", preview: "Table for six at half past seven. Lena is bringing the cake, so skip dessert.", time: "Yesterday", unread: true },
  { id: "4", sender: "Kestrel Air", subject: "Check in opens tomorrow", preview: "Flight KA 218 to Lisbon leaves on Saturday at 07:20. Seats can be chosen now.", time: "Yesterday", flagged: true },
  { id: "5", sender: "Mei Tanaka", subject: "Notes from the planning call", preview: "Three things we agreed on, and one we did not. I have put dates on each.", time: "Mon" },
  { id: "6", sender: "Larch Street Library", subject: "Two books are due soon", preview: "The Salt Road and Small Weather are due back on 14 December.", time: "Mon" },
  { id: "7", sender: "Rafael Duarte", subject: "Invoice 1042", preview: "Thanks for the quick turnaround. The invoice for November is attached.", time: "Sun" },
  { id: "8", sender: "Orchard Energy", subject: "Your December statement", preview: "Your statement is ready. This month you used 12% less than last month.", time: "Sat" },
]

const VIEWS = ["All", "Unread", "Flagged"] as const

const initials = (name: string) => name.split(/\s+/).slice(0, 2).map((word) => word[0]).join("").toUpperCase()

// A flag, drawn on the icons' 24 by 24 grid. Full when the message is flagged.
function Flag({ on }: { on: boolean }) {
  return (
    <Svg viewBox="0 0 24 24" fill="none" className={on ? "size-5 text-primary" : "size-5 text-muted-foreground"} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M6 21V4" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
      <Path d="M6 4.5h12l-2.5 4 2.5 4H6z" stroke="currentColor" fill={on ? "currentColor" : "none"} strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  )
}

export function Inbox({
  title = "Inbox",
  account = "maya@larchmail.example",
  messages = MESSAGES,
  onOpenMessage,
  onFlagMessage,
  onCompose,
  onSearch,
}: InboxProps) {
  const [view, setView] = React.useState<(typeof VIEWS)[number]>("All")

  const counts = { All: messages.length, Unread: messages.filter((m) => m.unread).length, Flagged: messages.filter((m) => m.flagged).length }
  const shown = messages.filter((m) => (view === "Unread" ? m.unread : view === "Flagged" ? m.flagged : true))

  return (
    <View className="flex-1 bg-background">
      <View className="px-5 pt-3">
        <View className="flex-row items-center justify-between">
          <Text numberOfLines={1} className="flex-1 text-sm text-muted-foreground">{account}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="Search mail" onPress={onSearch} className="-mr-2 size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="search" className="size-6 text-foreground" />
          </Pressable>
        </View>
        <View className="flex-row items-end justify-between">
          <Text accessibilityRole="header" className="text-[34px] font-bold leading-10 text-foreground">{title}</Text>
          <Text className="pb-1.5 text-[15px] text-muted-foreground">{counts.Unread ? `${counts.Unread} unread` : "All read"}</Text>
        </View>

        <View accessibilityRole="tablist" className="mt-4 flex-row rounded-2xl bg-muted p-1">
          {VIEWS.map((name) => {
            const on = name === view
            return (
              <Pressable key={name} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => setView(name)} className={on ? "h-11 flex-1 items-center justify-center rounded-[14px] border border-border bg-background" : "h-11 flex-1 items-center justify-center rounded-[14px] active:opacity-70"}>
                <Text className={on ? "text-[15px] font-semibold text-foreground" : "text-[15px] font-medium text-muted-foreground"}>{name}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-28 pt-2">
        {shown.map((m, index) => (
          <View key={m.id} className="flex-row items-center pl-2 pr-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${m.unread ? "Unread. " : ""}${m.sender}. ${m.subject}. ${m.preview} ${m.time}`}
              onPress={() => onOpenMessage?.(m.id)}
              className="flex-1 flex-row items-center active:opacity-70"
            >
              <View className="w-4 items-center">
                {m.unread ? <View className="size-2 rounded-full bg-primary" /> : null}
              </View>
              <View className="size-11 items-center justify-center rounded-full bg-secondary">
                <Text className="text-[15px] font-semibold text-secondary-foreground">{initials(m.sender)}</Text>
              </View>
              <View className={index ? "ml-3 flex-1 border-t border-border py-3" : "ml-3 flex-1 py-3"}>
                <View className="flex-row items-center gap-2">
                  <Text numberOfLines={1} className={m.unread ? "flex-1 text-[17px] font-bold leading-6 text-foreground" : "flex-1 text-[17px] font-medium leading-6 text-foreground"}>{m.sender}</Text>
                  <Text className="text-[13px] text-muted-foreground">{m.time}</Text>
                </View>
                <Text numberOfLines={1} className={m.unread ? "text-[15px] font-semibold leading-5 text-foreground" : "text-[15px] leading-5 text-foreground"}>{m.subject}</Text>
                <Text numberOfLines={1} className="mt-0.5 text-[15px] leading-5 text-muted-foreground">{m.preview}</Text>
              </View>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={m.flagged ? `Remove the flag from ${m.subject}` : `Flag ${m.subject}`}
              accessibilityState={{ selected: Boolean(m.flagged) }}
              onPress={() => onFlagMessage?.(m.id, !m.flagged)}
              className="size-11 items-center justify-center rounded-full active:bg-muted"
            >
              <Flag on={Boolean(m.flagged)} />
            </Pressable>
          </View>
        ))}

        {shown.length ? null : (
          <View className="items-center px-10 pt-16">
            <View className="size-20 items-center justify-center rounded-full bg-muted">
              {view === "Flagged" ? <Flag on={false} /> : <Icon name="check" className="size-8 text-muted-foreground" />}
            </View>
            <Text accessibilityRole="header" className="mt-6 text-center text-[22px] font-bold leading-7 text-foreground">
              {view === "Flagged" ? "No flagged mail" : view === "Unread" ? "You are all caught up" : "No mail yet"}
            </Text>
            <Text className="mt-2 text-center text-base leading-6 text-muted-foreground">
              {view === "Flagged" ? "Flag a message to keep it here until you have dealt with it." : view === "Unread" ? "Nothing new since you last looked." : "New messages will show up here."}
            </Text>
          </View>
        )}
      </ScrollView>

      <Pressable accessibilityRole="button" onPress={onCompose} className="absolute bottom-6 right-5 h-14 flex-row items-center gap-2 rounded-full bg-primary pl-5 pr-6 active:opacity-80">
        <Icon name="edit" className="size-5 text-primary-foreground" />
        <Text className="text-base font-semibold text-primary-foreground">Compose</Text>
      </Pressable>
    </View>
  )
}
