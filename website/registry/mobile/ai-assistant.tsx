// designlang mobile: AI assistant.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"

export type FlightOption = {
  id: string
  /** Two letters for the airline's badge. */
  code: string
  airline: string
  departs: string
  arrives: string
  /** Shown under the times: "6h 35m". */
  duration: string
  /** "Nonstop", or where it stops: "1 stop". */
  stops: string
  /** In dollars. */
  price: number
  /** A short note on the best option: "Fastest". */
  badge?: string
}

export type AssistantMessage = { id: string; role: "user" | "assistant"; text: string }

export type AiAssistantProps = {
  /** The model in use, shown in the header chip. */
  model?: string
  onModel?: () => void
  /** When the conversation started, shown above it. */
  started?: string
  /** What you asked. */
  prompt?: string
  /** The assistant's answer, before the search results. */
  reply?: string
  /** The search the assistant ran: "BOS to LIS". */
  route?: string
  /** The day searched: "Fri 18 Dec". */
  date?: string
  flights?: FlightOption[]
  /** The id of the flight picked in the results. */
  selected?: string
  onSelectFlight?: (id: string) => void
  /** What the assistant says after the results. */
  followUp?: string
  /** Messages after the first answer, oldest first. */
  more?: AssistantMessage[]
  suggestions?: string[]
  placeholder?: string
  /** Called with the text when a message is sent or a suggestion is pressed. */
  onSend?: (text: string) => void
  onAttach?: () => void
  onBack?: () => void
  onNewChat?: () => void
  onCopy?: () => void
  onRetry?: () => void
  onShare?: () => void
}

const FLIGHTS: FlightOption[] = [
  { id: "tp218", code: "TP", airline: "Tagus Air", departs: "7:40 am", arrives: "7:15 pm", duration: "6h 35m", stops: "Nonstop", price: 389, badge: "Fastest" },
  { id: "ib6152", code: "IB", airline: "Meseta", departs: "8:55 am", arrives: "11:50 pm", duration: "9h 55m", stops: "1 stop", price: 303, badge: "Cheapest" },
  { id: "ua952", code: "NL", airline: "Northline", departs: "10:20 am", arrives: "10:45 pm", duration: "7h 25m", stops: "Nonstop", price: 412 },
]

const SUGGESTIONS = ["Hold the 7:40 nonstop", "Show evening flights", "Add a hotel near Baixa"]

// The assistant's mark: a four-pointed star.
function Mark({ className }: { className: string }) {
  return (
    <Svg viewBox="0 0 24 24" className={className} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Path d="M12 2.5c.6 4.900 4.600 8.900 9.500 9.500-4.900.6-8.900 4.600-9.500 9.500-.6-4.900-4.600-8.900-9.500-9.500 4.900-.6 8.900-4.600 9.500-9.500z" fill="currentColor" />
    </Svg>
  )
}

function UserBubble({ text }: { text: string }) {
  return (
    <View className="max-w-[82%] self-end rounded-3xl rounded-br-lg bg-primary px-4 py-3">
      <Text className="text-[15px] leading-[22px] text-primary-foreground">{text}</Text>
    </View>
  )
}

function AssistantText({ text }: { text: string }) {
  return <Text className="text-[15px] leading-6 text-foreground">{text}</Text>
}

export function AiAssistant({
  model = "Atlas 4",
  onModel,
  started = "Today, 9:14 am",
  prompt = "Find me a morning flight from Boston to Lisbon on Friday the 18th. Carry-on only, under $420.",
  reply = "I found three morning flights that fit. The Tagus Air nonstop gets you in earliest; the Meseta connection through Madrid saves $86 but lands close to midnight.",
  route = "BOS to LIS",
  date = "Fri 18 Dec",
  flights = FLIGHTS,
  selected,
  onSelectFlight,
  followUp = "Want me to hold a seat? Fares on this route usually rise in the last two weeks.",
  more = [],
  suggestions = SUGGESTIONS,
  placeholder = "Ask Atlas anything",
  onSend,
  onAttach,
  onBack,
  onNewChat,
  onCopy,
  onRetry,
  onShare,
}: AiAssistantProps) {
  const [draft, setDraft] = React.useState("")
  const ready = draft.trim().length > 0
  const send = () => {
    if (!ready) return
    onSend?.(draft.trim())
    setDraft("")
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center border-b border-border px-3 pb-2 pt-1">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <View className="flex-1 items-center">
          <Pressable accessibilityRole="button" accessibilityLabel={`Model: ${model}. Change`} onPress={onModel} className="min-h-11 flex-row items-center gap-1.5 rounded-full border border-border bg-muted px-3.5 active:opacity-70">
            <Mark className="size-4 text-primary" />
            <Text className="text-[15px] font-semibold text-foreground">{model}</Text>
            <Icon name="chevron-down" strokeWidth={2.25} className="size-4 text-muted-foreground" />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="New chat" onPress={onNewChat} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="edit" className="size-[22px] text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="gap-5 px-4 pb-4 pt-4">
        <Text className="text-center text-xs font-medium text-muted-foreground">{started}</Text>
        <UserBubble text={prompt} />

        <View className="gap-3">
          <View className="flex-row items-center gap-2">
            <View className="size-7 items-center justify-center rounded-full bg-foreground">
              <Mark className="size-3.5 text-background" />
            </View>
            <Text className="text-[13px] font-semibold text-foreground">Atlas</Text>
          </View>
          <AssistantText text={reply} />

          <View className="overflow-hidden rounded-3xl border border-border bg-card">
            <View className="flex-row items-center gap-3 border-b border-border px-4 py-3">
              <View className="size-9 items-center justify-center rounded-[14px] bg-muted">
                <Icon name="send" className="size-[18px] text-foreground" />
              </View>
              <View className="flex-1">
                <Text className="text-[11px] font-semibold uppercase tracking-[1.2px] text-muted-foreground">Flight search</Text>
                <Text numberOfLines={1} className="text-[15px] font-semibold text-card-foreground">{route} · {date}</Text>
              </View>
              <Text className="text-xs font-medium text-muted-foreground">{flights.length} results</Text>
            </View>
            {flights.map((f, i) => {
              const on = f.id === selected
              return (
                <Pressable
                  key={f.id}
                  accessibilityRole="radio"
                  accessibilityLabel={`${f.airline}, departs ${f.departs}, arrives ${f.arrives}, ${f.duration}, ${f.stops}, $${f.price}${f.badge ? `, ${f.badge}` : ""}`}
                  accessibilityState={{ checked: on }}
                  onPress={() => onSelectFlight?.(f.id)}
                  className={`min-h-11 flex-row items-center gap-3 px-4 py-3.5 ${i < flights.length - 1 ? "border-b border-border" : ""} ${on ? "bg-background" : "active:bg-muted"}`}
                >
                  {on ? <View className="absolute bottom-0 left-0 top-0 w-1 bg-primary" /> : null}
                  <View className={on ? "size-10 items-center justify-center rounded-full bg-foreground" : "size-10 items-center justify-center rounded-full border border-border bg-background"}>
                    {on ? <Icon name="check" strokeWidth={2.5} className="size-5 text-background" /> : <Text className="text-xs font-bold text-foreground">{f.code}</Text>}
                  </View>
                  <View className="flex-1">
                    <View className="flex-row items-baseline gap-1.5">
                      <Text className="text-[17px] font-bold tracking-tight text-foreground">{f.departs}</Text>
                      <Icon name="arrow-right" strokeWidth={2} className="size-3 text-muted-foreground" />
                      <Text className="text-[17px] font-bold tracking-tight text-foreground">{f.arrives}</Text>
                    </View>
                    <Text numberOfLines={1} className="mt-0.5 text-xs text-muted-foreground">{f.airline} · {f.duration} · {f.stops}</Text>
                  </View>
                  <View className="items-end">
                    <Text className="text-[17px] font-bold tracking-tight text-foreground">${f.price}</Text>
                    {f.badge ? (
                      <View className="mt-1 rounded-full border border-border bg-background px-2 py-0.5">
                        <Text className="text-[10px] font-bold uppercase tracking-[0.6px] text-foreground">{f.badge}</Text>
                      </View>
                    ) : null}
                  </View>
                </Pressable>
              )
            })}
          </View>

          <AssistantText text={followUp} />
          <View className="-ml-2.5 flex-row">
            <Pressable accessibilityRole="button" accessibilityLabel="Copy the answer" onPress={onCopy} className="size-11 items-center justify-center rounded-full active:bg-muted">
              <Icon name="copy" className="size-[18px] text-muted-foreground" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={onRetry} className="size-11 items-center justify-center rounded-full active:bg-muted">
              <Icon name="repeat" className="size-[18px] text-muted-foreground" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Share the answer" onPress={onShare} className="size-11 items-center justify-center rounded-full active:bg-muted">
              <Icon name="share" className="size-[18px] text-muted-foreground" />
            </Pressable>
          </View>
        </View>

        {more.map((m) => (m.role === "user" ? <UserBubble key={m.id} text={m.text} /> : <AssistantText key={m.id} text={m.text} />))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="max-h-14 grow-0" contentContainerClassName="items-center gap-2 px-4 pb-2">
        {suggestions.map((s) => (
          <Pressable key={s} accessibilityRole="button" onPress={() => onSend?.(s)} className="min-h-11 justify-center rounded-full border border-border bg-card px-4 active:bg-muted">
            <Text className="text-[13px] font-semibold text-card-foreground">{s}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <View className="flex-row items-end gap-2 px-3 pb-2">
        <View className="min-h-[52px] flex-1 flex-row items-center gap-1 rounded-3xl border border-input bg-card pl-1 pr-1">
          <Pressable accessibilityRole="button" accessibilityLabel="Attach a file or photo" onPress={onAttach} className="size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="plus" className="size-[22px] text-card-foreground" />
          </Pressable>
          <TextInput value={draft} onChangeText={setDraft} onSubmitEditing={send} placeholder={placeholder} accessibilityLabel="Message Atlas" returnKeyType="send" className="h-11 flex-1 text-[15px] text-card-foreground placeholder:text-muted-foreground" />
          <Pressable accessibilityRole="button" accessibilityLabel="Send" accessibilityState={{ disabled: !ready }} disabled={!ready} onPress={send} className={ready ? "size-11 items-center justify-center rounded-full bg-primary active:opacity-80" : "size-11 items-center justify-center rounded-full bg-muted"}>
            <Icon name="send" strokeWidth={2} className={ready ? "size-5 text-primary-foreground" : "size-5 text-muted-foreground"} />
          </Pressable>
        </View>
      </View>
    </View>
  )
}
