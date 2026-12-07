// designlang mobile: Chat thread.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the drawn map, the voice note and the icons in ./lib/icons.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Circle, Icon, Path, Svg } from "./lib/icons"

export type ChatThreadMessage = {
  id: string
  /** The words. A voice note, place or plan can carry a line of words too. */
  text?: string
  /** True for a message you sent: it sits on the right, on the brand colour. */
  mine?: boolean
  /** A day to print above this message, such as "Today". */
  day?: string
  time?: string
  /** A voice note of this many seconds. */
  voice?: number
  /** A shared place, drawn as a small map. */
  place?: { name: string; detail: string }
  /** A plan with a yes or no answer. */
  plan?: { title: string; when: string; going: string[] }
  /** Photographs, as addresses with a description each. Two are shown side by side. */
  photos?: { uri: string; label: string }[]
  /** Reactions under the bubble, already counted: "2". */
  liked?: number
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
  /** Your answer to each plan, by message id. */
  answers?: Record<string, "yes" | "no">
  onAnswer?: (id: string, answer: "yes" | "no") => void
  /** The id of the voice note that is playing. */
  playing?: string
  onPlay?: (id: string) => void
  onOpenPlace?: (id: string) => void
  placeholder?: string
  /** Called with the trimmed text. Add it to `messages` to show it. */
  onSend?: (text: string) => void
  onBack?: () => void
  onCall?: () => void
  onAttach?: () => void
}

const MESSAGES: ChatThreadMessage[] = [
  { id: "1", day: "Today", place: { name: "Hollow Pine car park", detail: "Start of the ridge path, 1.2 km" }, text: "Meet here on Saturday?", time: "9:12" },
  { id: "2", mine: true, text: "Yes. It stays dry until four.", time: "9:20", liked: 1 },
  { id: "3", plan: { title: "Ridge walk", when: "Saturday, 8:00", going: ["NH", "TK"] }, time: "9:22" },
  { id: "4", mine: true, voice: 14, time: "9:38" },
]

const initials = (name: string) => name.split(" ").map((word) => word[0]).slice(0, 2).join("").toUpperCase()
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`

// A voice note's bars, the same every time for a message.
const bars = (seed: string, n = 26) => {
  let x = [...seed].reduce((a, c) => a * 33 + c.charCodeAt(0), 5) >>> 0
  return Array.from({ length: n }, (_, i) => {
    x = (x * 1664525 + 1013904223) >>> 0
    return 0.25 + 0.75 * Math.abs(Math.sin(i * 0.7 + (x % 100) / 40))
  })
}

export function ChatThread({
  name = "Noor Halvorsen",
  status = "Active now",
  active = true,
  messages = MESSAGES,
  receipt = "Read 9:38",
  typing = false,
  answers = {},
  onAnswer,
  playing,
  onPlay,
  onOpenPlace,
  placeholder = "Message",
  onSend,
  onBack,
  onCall,
  onAttach,
}: ChatThreadProps) {
  const [draft, setDraft] = React.useState("")
  const ready = draft.trim().length > 0
  const lastMine = messages.reduce((found, m, i) => (m.mine ? i : found), -1)
  const first = name.split(" ")[0]

  const send = () => {
    if (!ready) return
    onSend?.(draft.trim())
    setDraft("")
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-2 border-b border-border px-2 pb-2 pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <View className="size-11 items-center justify-center rounded-full bg-foreground">
          <Text className="text-sm font-bold text-background">{initials(name)}</Text>
          {active ? <View className="absolute bottom-0 right-0 size-3.5 rounded-full border-2 border-background bg-primary" /> : null}
        </View>
        <View className="flex-1 pl-1">
          <Text accessibilityRole="header" numberOfLines={1} className="text-base font-semibold leading-5 text-foreground">{name}</Text>
          <Text numberOfLines={1} className="text-xs text-muted-foreground">{status}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Call ${first}`} onPress={onCall} className="size-11 items-center justify-center rounded-full border border-border active:bg-muted">
          <Icon name="phone" className="size-5 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-1.5 px-4 pb-3 pt-2">
        {messages.map((m, i) => {
          const next = messages[i + 1]
          const tail = !next || next.mine !== m.mine || !!next.day
          const bubble = m.mine ? "bg-primary" : "border border-border bg-card"
          const ink = m.mine ? "text-primary-foreground" : "text-card-foreground"
          const corner = m.mine ? (tail ? "rounded-3xl rounded-br-lg" : "rounded-3xl") : tail ? "rounded-3xl rounded-bl-lg" : "rounded-3xl"
          const answer = answers[m.id]
          return (
            <React.Fragment key={m.id}>
              {m.day ? (
                <View className="my-2 self-center rounded-full bg-muted px-3 py-1">
                  <Text className="text-xs font-semibold text-foreground">{m.day}</Text>
                </View>
              ) : null}
              <View className={m.mine ? "max-w-[80%] self-end" : "max-w-[80%] self-start"}>
                {m.photos?.length ? (
                  <View className="mb-1 flex-row gap-1">
                    {m.photos.slice(0, 2).map((p) => (
                      <Image key={p.uri} source={{ uri: p.uri }} accessibilityLabel={p.label} className="h-36 w-[118px] rounded-3xl bg-muted" />
                    ))}
                  </View>
                ) : null}

                {m.place ? (
                  <Pressable accessibilityRole="button" accessibilityLabel={`Place: ${m.place.name}, ${m.place.detail}. Open the map`} onPress={() => onOpenPlace?.(m.id)} className={`w-[248px] overflow-hidden ${corner} border border-border bg-card active:opacity-80`}>
                    <View className="h-[92px] bg-muted">
                      <Svg viewBox="0 0 248 104" preserveAspectRatio="xMidYMid slice" fill="none" className="h-[92px] w-full">
                        <Path d="M-10 70C40 60 70 90 120 72S200 30 260 40" strokeWidth={10} strokeLinecap="round" className="stroke-background" />
                        <Path d="M60 -10C70 30 50 60 80 120" strokeWidth={7} className="stroke-background" />
                        <Path d="M170 -10L190 120" strokeWidth={5} className="stroke-background" />
                        <Path d="M-10 25L260 10" strokeWidth={4} className="stroke-background" />
                        <Path d="M20 100C60 80 100 96 150 64" strokeWidth={2} strokeDasharray="4 5" strokeLinecap="round" className="stroke-foreground" />
                        <Circle cx={20} cy={100} r={4} className="fill-foreground" />
                        <Circle cx={150} cy={64} r={18} className="fill-primary" opacity={0.2} />
                      </Svg>
                      <View className="absolute items-center" style={{ left: 138, top: 46 }}>
                        <View className="size-6 items-center justify-center rounded-full border-[3px] border-background bg-primary" />
                      </View>
                    </View>
                    <View className="px-4 py-3">
                      <Text numberOfLines={1} className="text-[15px] font-semibold text-card-foreground">{m.place.name}</Text>
                      <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{m.place.detail}</Text>
                    </View>
                  </Pressable>
                ) : null}

                {m.plan ? (
                  <View className={`w-[248px] ${corner} bg-foreground p-4`}>
                    <View className="flex-row items-center gap-2">
                      <Icon name="calendar" className="size-4 text-background" />
                      <Text className="text-xs font-semibold uppercase tracking-[1px] text-background">Plan</Text>
                    </View>
                    <Text className="mt-2 text-xl font-bold leading-6 text-background">{m.plan.title}</Text>
                    <Text className="text-[13px] text-background">{m.plan.when}</Text>
                    <View className="mt-3 flex-row items-center">
                      {[...m.plan.going, ...(answer === "yes" ? ["You"] : [])].map((p, k) => (
                        <View key={p} className="size-7 items-center justify-center rounded-full border-2 border-foreground bg-background" style={{ marginLeft: k ? -6 : 0 }}>
                          <Text className="text-[9px] font-bold text-foreground">{p === "You" ? "ME" : p}</Text>
                        </View>
                      ))}
                      <Text className="ml-2 text-xs text-background">{m.plan.going.length + (answer === "yes" ? 1 : 0)} going</Text>
                    </View>
                    <View className="mt-3 flex-row gap-2">
                      {(["yes", "no"] as const).map((a) => {
                        const on = answer === a
                        return (
                          <Pressable key={a} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={a === "yes" ? `Going to ${m.plan!.title}` : `Not going to ${m.plan!.title}`} onPress={() => onAnswer?.(m.id, a)} className={on ? "h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-background" : "h-11 flex-1 items-center justify-center rounded-full border border-background active:opacity-70"}>
                            {on ? <Icon name="check" strokeWidth={2.5} className="size-4 text-foreground" /> : null}
                            <Text className={on ? "text-sm font-semibold text-foreground" : "text-sm font-semibold text-background"}>{a === "yes" ? "Going" : "Can't"}</Text>
                          </Pressable>
                        )
                      })}
                    </View>
                  </View>
                ) : null}

                {m.voice ? (
                  <View className={`h-14 w-[232px] flex-row items-center gap-2 pl-1.5 pr-4 ${bubble} ${corner}`}>
                    <Pressable accessibilityRole="button" accessibilityLabel={playing === m.id ? "Pause voice note" : `Play voice note, ${m.voice} seconds`} onPress={() => onPlay?.(m.id)} className={m.mine ? "size-11 items-center justify-center rounded-full bg-primary-foreground active:opacity-80" : "size-11 items-center justify-center rounded-full bg-foreground active:opacity-80"}>
                      <Icon name={playing === m.id ? "pause" : "play"} filled strokeWidth={playing === m.id ? 3 : 1.75} className={m.mine ? "size-4 text-primary" : "size-4 text-background"} />
                    </Pressable>
                    <View className="h-7 flex-1 flex-row items-center justify-between" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                      {bars(m.id).map((h, k) => (
                        <View key={k} className={m.mine ? "w-[3px] rounded-full bg-primary-foreground" : "w-[3px] rounded-full bg-foreground"} style={{ height: Math.round(h * 26), opacity: playing === m.id || k < 9 ? 1 : 0.45 }} />
                      ))}
                    </View>
                    <Text className={`text-xs font-semibold ${ink}`}>{clock(m.voice)}</Text>
                  </View>
                ) : null}

                {m.text ? (
                  <View className={`px-4 py-2.5 ${bubble} ${corner} ${m.place || m.plan || m.voice ? "mt-1" : ""}`}>
                    <Text className={`text-[15px] leading-[21px] ${ink}`}>{m.text}</Text>
                  </View>
                ) : null}

                {m.liked ? (
                  <View className={m.mine ? "-mt-2 mr-3 flex-row items-center gap-1 self-end rounded-full border-2 border-background bg-card px-2 py-0.5" : "-mt-2 ml-3 flex-row items-center gap-1 self-start rounded-full border-2 border-background bg-card px-2 py-0.5"}>
                    <Icon name="heart" filled className="size-3 text-primary" />
                    <Text className="text-[11px] font-semibold text-card-foreground">{m.liked}</Text>
                  </View>
                ) : null}

                {tail && m.time ? (
                  <Text className={m.mine ? "mt-1 self-end text-[11px] text-muted-foreground" : "mt-1 self-start text-[11px] text-muted-foreground"}>{i === lastMine && receipt ? `${receipt}` : m.time}</Text>
                ) : null}
              </View>
            </React.Fragment>
          )
        })}

        {typing ? (
          <View accessibilityLabel={`${first} is typing`} className="mt-1 h-10 flex-row items-center gap-1 self-start rounded-3xl rounded-bl-lg border border-border bg-card px-4">
            {[1, 0.6, 0.3].map((o) => (
              <View key={o} className="size-2 rounded-full bg-foreground" style={{ opacity: o }} />
            ))}
          </View>
        ) : null}
      </ScrollView>

      <View className="flex-row items-end gap-2 border-t border-border px-3 pb-2 pt-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Attach" onPress={onAttach} className="size-11 items-center justify-center rounded-full bg-muted active:opacity-70">
          <Icon name="plus" className="size-[22px] text-foreground" />
        </Pressable>
        <View className="min-h-11 flex-1 justify-center rounded-3xl border border-input px-4">
          <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={send} placeholder={placeholder} accessibilityLabel={`Message ${first}`} returnKeyType="send" className="h-11 text-[15px] text-foreground placeholder:text-muted-foreground" />
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={ready ? "Send" : "Record a voice note"} onPress={ready ? send : undefined} className={ready ? "size-11 items-center justify-center rounded-full bg-primary active:opacity-80" : "size-11 items-center justify-center rounded-full bg-foreground active:opacity-80"}>
          <Icon name={ready ? "send" : "mic"} strokeWidth={2} className={ready ? "size-5 text-primary-foreground" : "size-5 text-background"} />
        </Pressable>
      </View>
    </View>
  )
}
