// designlang mobile: Chat list.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Icon } from "./lib/icons"

export type ChatListConversation = {
  id: string
  name: string
  /** The last message, cut to one line. */
  preview: string
  time: string
  /** How many messages are unread. Leave out, or 0, for none. */
  unread?: number
  /** Keep it in the Pinned section above the rest. */
  pinned?: boolean
  /** Show the status dot on the picture. */
  active?: boolean
}

export type ChatListPerson = { id: string; name: string }

export type ChatListProps = {
  title?: string
  /** People who are around now, shown in the row under the search field. */
  people?: ChatListPerson[]
  conversations?: ChatListConversation[]
  onOpenConversation?: (id: string) => void
  onOpenPerson?: (id: string) => void
  onNewMessage?: () => void
}

const initials = (name: string) => name.split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase()

// Pictures are initials, on one of two quiet colours so neighbours differ.
function Avatar({ name, index, active, large = false }: { name: string; index: number; active?: boolean; large?: boolean }) {
  const even = index % 2 === 0
  return (
    <View className={`${large ? "size-[60px]" : "size-[52px]"} items-center justify-center rounded-full border border-border ${even ? "bg-secondary" : "bg-accent"}`}>
      <Text className={`${large ? "text-lg" : "text-base"} font-semibold ${even ? "text-secondary-foreground" : "text-accent-foreground"}`}>{initials(name)}</Text>
      {active ? <View className="absolute bottom-0 right-0 size-4 rounded-full border-2 border-background bg-primary" /> : null}
    </View>
  )
}

export function ChatList({
  title = "Messages",
  people = [
    { id: "p1", name: "Noor Halvorsen" },
    { id: "p2", name: "Teo Marchetti" },
    { id: "p3", name: "Ines Okafor" },
    { id: "p4", name: "Sam Lindqvist" },
    { id: "p5", name: "Priya Anand" },
    { id: "p6", name: "Jonah Reyes" },
  ],
  conversations = [
    { id: "c1", name: "Noor Halvorsen", preview: "Eight works. I will bring coffee.", time: "9:38", pinned: true, active: true },
    { id: "c2", name: "Flat on Alder Street", preview: "Teo: the plumber is coming on Friday", time: "9:02", unread: 3, pinned: true },
    { id: "c3", name: "Ines Okafor", preview: "Did you see the photos from the lake?", time: "8:47", unread: 1, active: true },
    { id: "c4", name: "Sam Lindqvist", preview: "You: sending the invoice this afternoon", time: "Yesterday" },
    { id: "c5", name: "Book club", preview: "Priya: chapter nine was the best one yet", time: "Yesterday", unread: 12 },
    { id: "c6", name: "Jonah Reyes", preview: "Thanks again for the lift", time: "Mon" },
    { id: "c7", name: "Priya Anand", preview: "You: see you at the market", time: "Sun" },
  ],
  onOpenConversation,
  onOpenPerson,
  onNewMessage,
}: ChatListProps) {
  const [query, setQuery] = React.useState("")
  const wanted = query.trim().toLowerCase()
  const shown = conversations.filter((item) => item.name.toLowerCase().includes(wanted))
  const sections = [
    { label: "Pinned", icon: "pin" as const, rows: shown.filter((item) => item.pinned) },
    { label: "All messages", icon: "chat" as const, rows: shown.filter((item) => !item.pinned) },
  ].filter((section) => section.rows.length > 0)

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 pb-3 pt-2">
        <Text accessibilityRole="header" className="text-[32px] font-bold leading-10 text-foreground">{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="New message" onPress={onNewMessage} className="size-11 items-center justify-center rounded-full bg-primary active:opacity-80">
          <Icon name="edit" className="size-5 text-primary-foreground" />
        </Pressable>
      </View>

      <View className="px-5 pb-2">
        <View className="h-12 flex-row items-center gap-3 rounded-2xl border border-input bg-card pl-4 pr-1">
          <Icon name="search" className="size-5 text-muted-foreground" />
          <TextInput
            accessibilityLabel="Search conversations by name"
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name"
            autoCapitalize="none"
            returnKeyType="search"
            className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear the search" onPress={() => setQuery("")} className="size-11 items-center justify-center rounded-full active:bg-muted">
              <Icon name="x" className="size-[18px] text-muted-foreground" />
            </Pressable>
          ) : null}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        {wanted ? null : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-1 px-3 pt-3">
            {people.map((person, i) => (
              <Pressable key={person.id} accessibilityRole="button" accessibilityLabel={`${person.name}, active now`} onPress={() => onOpenPerson?.(person.id)} className="w-[76px] items-center gap-1.5 rounded-2xl py-1 active:opacity-70">
                <Avatar name={person.name} index={i} active large />
                <Text numberOfLines={1} className="text-[13px] text-foreground">{person.name.split(" ")[0]}</Text>
              </Pressable>
            ))}
          </ScrollView>
        )}

        {sections.map((section) => (
          <View key={section.label} className="mt-5">
            <View className="flex-row items-center gap-1.5 px-5 pb-1">
              <Icon name={section.icon} className="size-3.5 text-muted-foreground" />
              <Text accessibilityRole="header" className="text-[13px] font-semibold text-muted-foreground">{section.label}</Text>
            </View>
            {section.rows.map((item) => {
              const unread = item.unread ?? 0
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${item.name}. ${item.preview}. ${item.time}${unread ? `. ${unread} unread` : ""}`}
                  onPress={() => onOpenConversation?.(item.id)}
                  className="min-h-[72px] flex-row items-center gap-3 px-5 active:bg-muted"
                >
                  <Avatar name={item.name} index={conversations.indexOf(item)} active={item.active} />
                  <View className="flex-1 gap-0.5">
                    <View className="flex-row items-center gap-2">
                      <Text numberOfLines={1} className={unread ? "flex-1 text-base font-bold text-foreground" : "flex-1 text-base font-semibold text-foreground"}>{item.name}</Text>
                      <Text className={unread ? "text-[13px] font-semibold text-foreground" : "text-[13px] text-muted-foreground"}>{item.time}</Text>
                    </View>
                    <View className="flex-row items-center gap-2">
                      <Text numberOfLines={1} className={unread ? "flex-1 text-[15px] leading-6 text-foreground" : "flex-1 text-[15px] leading-6 text-muted-foreground"}>{item.preview}</Text>
                      {unread ? (
                        <View className="h-6 min-w-6 items-center justify-center rounded-full bg-primary px-1.5">
                          <Text className="text-xs font-bold text-primary-foreground">{unread > 99 ? "99+" : unread}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                </Pressable>
              )
            })}
          </View>
        ))}

        {sections.length === 0 ? (
          <View accessibilityLiveRegion="polite" className="items-center px-10 pt-16">
            <View className="size-16 items-center justify-center rounded-full bg-muted">
              <Icon name="search" className="size-7 text-muted-foreground" />
            </View>
            <Text className="mt-4 text-center text-lg font-semibold text-foreground">No one by that name</Text>
            <Text className="mt-1 text-center text-[15px] leading-[22px] text-muted-foreground">Check the spelling, or start a new message.</Text>
          </View>
        ) : null}
      </ScrollView>
    </View>
  )
}
