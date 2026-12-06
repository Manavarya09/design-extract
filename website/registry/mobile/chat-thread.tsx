// designlang mobile: Chat thread.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Icon } from "./lib/icons"

export type ChatThreadMessage = {
  id: string
  text: string
  /** True for a message you sent: it sits on the right, on the brand colour. */
  mine?: boolean
  /** A day to print above this message, such as "Today". */
  day?: string
  time?: string
}

export type ChatThreadProps = {
  name?: string
  /** The line under the name. */
  status?: string
  /** Show the dot on the picture. */
  active?: boolean
  messages?: ChatThreadMessage[]
  /** The line under your last message, such as "Delivered" or "Read 9:38". */
  receipt?: string
  /** Show the other person as typing. */
  typing?: boolean
  placeholder?: string
  /** Called with the trimmed text. Add it to `messages` to show it. */
  onSend?: (text: string) => void
  onBack?: () => void
  onCall?: () => void
  onAttach?: () => void
}

const initials = (name: string) => name.split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase()

export function ChatThread({
  name = "Noor Halvorsen",
  status = "Active now",
  active = true,
  messages = [
    { id: "a", day: "Yesterday", text: "Found the trail map.", time: "18:02" },
    { id: "b", mine: true, text: "Nice, bring it along.", time: "18:10" },
    { id: "1", day: "Today", text: "Are we still on for the ridge walk on Saturday?", time: "9:12" },
    { id: "2", mine: true, text: "Yes. I checked the forecast and it stays dry until four.", time: "9:20" },
    { id: "3", text: "Good. I can drive.", time: "9:21" },
    { id: "4", text: "Leaving at eight?", time: "9:21" },
    { id: "5", mine: true, text: "Eight works. I will bring coffee.", time: "9:38" },
  ],
  receipt = "Read 9:38",
  typing = false,
  placeholder = "Message",
  onSend,
  onBack,
  onCall,
  onAttach,
}: ChatThreadProps) {
  const [draft, setDraft] = React.useState("")
  const thread = React.useRef<ScrollView>(null)
  const ready = draft.trim().length > 0
  const lastMine = messages.reduce((found, message, i) => (message.mine ? i : found), -1)
  const first = name.split(" ")[0]

  const send = () => {
    if (!ready) return
    onSend?.(draft.trim())
    setDraft("")
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-1 border-b border-border px-3 pb-2 pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <View className="size-11 items-center justify-center rounded-full bg-secondary">
          <Text className="text-[15px] font-semibold text-secondary-foreground">{initials(name)}</Text>
          {active ? <View className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-background bg-primary" /> : null}
        </View>
        <View className="ml-2 flex-1">
          <Text accessibilityRole="header" numberOfLines={1} className="text-[17px] font-semibold text-foreground">{name}</Text>
          <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{status}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Call ${name}`} onPress={onCall} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="phone" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      {/* The newest message stays in view: the thread is pinned to its end. */}
      <ScrollView ref={thread} onContentSizeChange={() => thread.current?.scrollToEnd({ animated: true })} className="flex-1 flex-col-reverse" contentContainerClassName="flex-grow justify-end px-4 pb-3 pt-4">
        {messages.map((message, i) => {
          const joined = i > 0 && !message.day && Boolean(messages[i - 1].mine) === Boolean(message.mine)
          const tail = i === messages.length - 1 || Boolean(messages[i + 1].day) || Boolean(messages[i + 1].mine) !== Boolean(message.mine)
          return (
            <View key={message.id}>
              {message.day ? (
                <View className="mb-4 mt-1 flex-row items-center gap-3">
                  <View className="h-px flex-1 bg-border" />
                  <Text className="text-xs font-medium text-muted-foreground">{message.day}</Text>
                  <View className="h-px flex-1 bg-border" />
                </View>
              ) : null}
              <View accessible accessibilityLabel={`${message.mine ? "You" : first}: ${message.text}${message.time ? `, ${message.time}` : ""}`} className={`${joined ? "mt-1" : i === 0 || message.day ? "" : "mt-4"} max-w-[80%] ${message.mine ? "self-end items-end" : "self-start items-start"}`}>
                <View className={message.mine ? `rounded-3xl bg-primary px-4 py-2.5 ${tail ? "rounded-br-lg" : ""}` : `rounded-3xl border border-border bg-muted px-4 py-2.5 ${tail ? "rounded-bl-lg" : ""}`}>
                  <Text className={message.mine ? "text-base leading-[22px] text-primary-foreground" : "text-base leading-[22px] text-foreground"}>{message.text}</Text>
                </View>
                {tail && message.time && i !== lastMine ? <Text className="mx-1 mt-1 text-xs text-muted-foreground">{message.time}</Text> : null}
              </View>
              {i === lastMine && receipt ? (
                <View className="mr-1 mt-1 flex-row items-center justify-end gap-1">
                  <Icon name="check" strokeWidth={2.25} className="size-3.5 text-muted-foreground" />
                  <Text accessibilityLiveRegion="polite" className="text-xs text-muted-foreground">{receipt}</Text>
                </View>
              ) : null}
            </View>
          )
        })}

        {typing ? (
          <View accessible accessibilityLiveRegion="polite" accessibilityLabel={`${first} is typing`} className="mt-4 flex-row items-end gap-2">
            <View className="size-7 items-center justify-center rounded-full bg-secondary">
              <Text className="text-[11px] font-semibold text-secondary-foreground">{initials(name)}</Text>
            </View>
            <View className="h-10 flex-row items-center gap-1.5 rounded-3xl rounded-bl-lg border border-border bg-muted px-4">
              <View className="size-2 rounded-full bg-muted-foreground opacity-40" />
              <View className="size-2 rounded-full bg-muted-foreground opacity-70" />
              <View className="size-2 rounded-full bg-muted-foreground" />
            </View>
          </View>
        ) : null}
      </ScrollView>

      <View className="flex-row items-center gap-2 border-t border-border bg-background px-3 pb-2 pt-2.5">
        <Pressable accessibilityRole="button" accessibilityLabel="Add a photo or file" onPress={onAttach} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="plus" className="size-6 text-foreground" />
        </Pressable>
        <View className="h-11 flex-1 flex-row items-center rounded-full border border-input bg-card px-4">
          <TextInput
            accessibilityLabel={`Message ${first}`}
            value={draft}
            onChangeText={setDraft}
            placeholder={placeholder}
            returnKeyType="send"
            onSubmitEditing={send}
            className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
          />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Send" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={send} className="size-11 items-center justify-center rounded-full bg-primary active:opacity-80 disabled:opacity-60">
          <Icon name="send" className="size-5 text-primary-foreground" />
        </Pressable>
      </View>
    </View>
  )
}
