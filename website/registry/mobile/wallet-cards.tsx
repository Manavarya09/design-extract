// designlang mobile: Wallet cards.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg } from "./lib/icons"

export type WalletPayment = { id: string; merchant: string; when: string; amount: number }

export type WalletCard = {
  id: string
  /** What the owner calls it: "Everyday", "Travel". */
  label: string
  /** "Debit", "Credit" or "Virtual". */
  kind: string
  last4: string
  holder: string
  expires: string
  /** Which theme colour the card is drawn in. */
  tone: "primary" | "secondary" | "accent" | "foreground"
  spent: number
  limit: number
  payments: WalletPayment[]
}

export type WalletCardsProps = {
  title?: string
  cards?: WalletCard[]
  /** Written before every amount. */
  currency?: string
  /** The card at the front to begin with. Defaults to the first. */
  initialCardId?: string
  /** Ids of the cards that are frozen to begin with. */
  initialFrozen?: string[]
  onCardChange?: (id: string) => void
  /** Called with the card and whether it is now frozen. */
  onFreezeChange?: (id: string, frozen: boolean) => void
  onAddCard?: () => void
  onPaymentPress?: (id: string) => void
}

const CARDS: WalletCard[] = [
  {
    id: "everyday", label: "Everyday", kind: "Debit", last4: "4821", holder: "Maya Lindqvist", expires: "08/29", tone: "primary", spent: 1240.5, limit: 3000,
    payments: [
      { id: "p1", merchant: "Larch Coffee", when: "Today, 8:12 am", amount: 4.8 },
      { id: "p2", merchant: "Northside Grocer", when: "Yesterday, 6:40 pm", amount: 62.35 },
      { id: "p3", merchant: "Tram pass", when: "Friday, 7:55 am", amount: 28 },
    ],
  },
  {
    id: "travel", label: "Travel", kind: "Credit", last4: "0937", holder: "Maya Lindqvist", expires: "11/28", tone: "accent", spent: 418, limit: 5000,
    payments: [
      { id: "p4", merchant: "Harbour Hotel", when: "2 December", amount: 286 },
      { id: "p5", merchant: "Coastline Rail", when: "1 December", amount: 74.5 },
      { id: "p6", merchant: "Pier Bistro", when: "1 December", amount: 57.5 },
    ],
  },
  {
    id: "online", label: "Online", kind: "Virtual", last4: "6610", holder: "Maya Lindqvist", expires: "03/27", tone: "foreground", spent: 96.2, limit: 500,
    payments: [
      { id: "p7", merchant: "Quillbook", when: "4 December", amount: 12.99 },
      { id: "p8", merchant: "Fernwood Records", when: "30 November", amount: 34 },
      { id: "p9", merchant: "Parcel Post", when: "28 November", amount: 49.21 },
    ],
  },
]

// The colour classes for each card tone, written out in full so the
// stylesheet build finds them.
const TONES = {
  primary: { bg: "bg-primary", ink: "text-primary-foreground", line: "bg-primary-foreground", edge: "border-primary-foreground", stroke: "stroke-primary-foreground" },
  secondary: { bg: "border border-border bg-secondary", ink: "text-secondary-foreground", line: "bg-secondary-foreground", edge: "border-secondary-foreground", stroke: "stroke-secondary-foreground" },
  foreground: { bg: "bg-foreground", ink: "text-background", line: "bg-background", edge: "border-background", stroke: "stroke-background" },
  accent: { bg: "border border-border bg-accent", ink: "text-accent-foreground", line: "bg-accent-foreground", edge: "border-accent-foreground", stroke: "stroke-accent-foreground" },
} as const

const money = (amount: number, currency: string) => currency + amount.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",")
const initialsOf = (name: string) => name.split(" ").slice(0, 2).map((word) => word[0]).join("").toUpperCase()

export function WalletCards({
  title = "Wallet",
  cards = CARDS,
  currency = "$",
  initialCardId,
  initialFrozen = [],
  onCardChange,
  onFreezeChange,
  onAddCard,
  onPaymentPress,
}: WalletCardsProps) {
  const [front, setFront] = React.useState(initialCardId ?? cards[0]?.id)
  const [frozen, setFrozen] = React.useState<string[]>(initialFrozen)
  const card = cards.find((c) => c.id === front) ?? cards[0]
  if (!card) return <View className="flex-1 bg-background" />
  const tone = TONES[card.tone]
  const isFrozen = frozen.includes(card.id)
  const behind = cards.filter((c) => c.id !== card.id)
  const used = Math.min(1, card.spent / card.limit)

  const pick = (id: string) => {
    setFront(id)
    onCardChange?.(id)
  }
  const freeze = () => {
    const next = !isFrozen
    setFrozen(next ? [...frozen, card.id] : frozen.filter((id) => id !== card.id))
    onFreezeChange?.(card.id, next)
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 pb-2 pt-1">
        <Text accessibilityRole="header" className="text-[34px] font-bold leading-10 tracking-tight text-foreground">{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Add a card" onPress={onAddCard} className="size-11 items-center justify-center rounded-full bg-foreground active:opacity-70">
          <Icon name="plus" strokeWidth={2.25} className="size-5 text-background" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-2">
        {/* The other cards, filed behind: their top edge shows. Press one to bring it forward. */}
        {behind.map((c) => {
          const t = TONES[c.tone]
          return (
            <Pressable key={c.id} accessibilityRole="button" accessibilityLabel={`Show the ${c.label} card, ending ${c.last4}`} onPress={() => pick(c.id)} className={`-mb-6 h-[72px] flex-row items-start justify-between rounded-3xl px-5 pt-3.5 active:opacity-90 ${t.bg}`}>
              <Text className={`text-sm font-semibold ${t.ink}`}>{c.label}</Text>
              <Text className={`text-sm font-medium tracking-[1px] ${t.ink}`}>•••• {c.last4}</Text>
            </Pressable>
          )
        })}

        <View accessibilityRole="image" accessibilityLabel={`${card.label} ${card.kind} card ending ${card.last4}, ${card.holder}, expires ${card.expires}${isFrozen ? ", frozen" : ""}`} className={`aspect-[1.586] w-full justify-between overflow-hidden rounded-3xl p-5 shadow-2xl ${tone.bg}`}>
          <Svg viewBox="0 0 320 202" preserveAspectRatio="xMaxYMid slice" fill="none" className="absolute inset-0 h-full w-full">
            <Circle cx={300} cy={10} r={92} strokeWidth={26} className={tone.stroke} opacity={0.1} />
            <Circle cx={250} cy={250} r={80} strokeWidth={18} className={tone.stroke} opacity={0.1} />
          </Svg>
          <View className="flex-row items-start justify-between">
            <View>
              <Text className={`text-lg font-bold ${tone.ink}`}>{card.label}</Text>
              <Text className={`text-xs font-medium ${tone.ink}`}>{card.kind}</Text>
            </View>
            {isFrozen ? (
              <View className="flex-row items-center gap-1 rounded-full bg-background px-2.5 py-1">
                <Icon name="lock" strokeWidth={2} className="size-3.5 text-foreground" />
                <Text className="text-xs font-semibold text-foreground">Frozen</Text>
              </View>
            ) : (
              <Svg viewBox="0 0 24 24" fill="none" className="size-6">
                {["M8 8.5a5 5 0 0 1 0 7", "M11.5 6a8.5 8.5 0 0 1 0 12", "M15 3.5a12 12 0 0 1 0 17"].map((d) => (
                  <Path key={d} d={d} strokeWidth={1.75} strokeLinecap="round" className={tone.stroke} />
                ))}
              </Svg>
            )}
          </View>
          <View className={`h-8 w-11 rounded-lg border opacity-80 ${tone.edge}`}>
            <View className={`absolute left-0 right-0 top-[10px] h-px ${tone.line}`} />
            <View className={`absolute left-0 right-0 top-[20px] h-px ${tone.line}`} />
            <View className={`absolute bottom-0 left-[14px] top-0 w-px ${tone.line}`} />
          </View>
          <View>
            <Text className={`text-[22px] font-semibold tracking-[3px] ${tone.ink}`}>•••• {card.last4}</Text>
            <View className="mt-2 flex-row items-end justify-between">
              <View className="flex-row gap-5">
                <View>
                  <Text className={`text-[10px] font-semibold uppercase tracking-[1px] ${tone.ink}`}>Holder</Text>
                  <Text className={`text-[13px] font-semibold ${tone.ink}`}>{card.holder}</Text>
                </View>
                <View>
                  <Text className={`text-[10px] font-semibold uppercase tracking-[1px] ${tone.ink}`}>Expires</Text>
                  <Text className={`text-[13px] font-semibold ${tone.ink}`}>{card.expires}</Text>
                </View>
              </View>
              <View className="flex-row">
                <View className={`size-7 rounded-full ${tone.line} opacity-90`} />
                <View className={`-ml-3 size-7 rounded-full border-2 ${tone.edge} opacity-90`} />
              </View>
            </View>
          </View>
        </View>

        <View className="mt-6 flex-row items-end justify-between">
          <View>
            <Text className="text-[13px] font-medium text-muted-foreground">Spent this month</Text>
            <Text className="text-[30px] font-bold leading-9 tracking-tight text-foreground">{money(card.spent, currency)}</Text>
          </View>
          <Text className="pb-1.5 text-[13px] text-muted-foreground">of {money(card.limit, currency).replace(/\.00$/, "")}</Text>
        </View>
        <View accessibilityRole="progressbar" accessibilityLabel="Spent against the monthly limit" accessibilityValue={{ min: 0, max: 100, now: Math.round(used * 100), text: `${Math.round(used * 100)} percent of the limit` }} className="mt-3 h-2 flex-row overflow-hidden rounded-full bg-border">
          <View className="h-2 rounded-full bg-foreground" style={{ width: `${used * 100}%` }} />
        </View>

        <View className="mt-5 flex-row gap-3">
          <Pressable accessibilityRole="switch" accessibilityLabel="Freeze card" accessibilityState={{ checked: isFrozen }} onPress={freeze} className={isFrozen ? "h-[72px] flex-1 items-center justify-center gap-1 rounded-3xl bg-foreground active:opacity-80" : "h-[72px] flex-1 items-center justify-center gap-1 rounded-3xl border border-border bg-card active:opacity-80"}>
            <Icon name="lock" className={isFrozen ? "size-5 text-background" : "size-5 text-foreground"} />
            <Text className={isFrozen ? "text-[13px] font-semibold text-background" : "text-[13px] font-semibold text-card-foreground"}>{isFrozen ? "Frozen" : "Freeze"}</Text>
          </Pressable>
          {[
            { label: "Details", icon: "eye" as const },
            { label: "Limits", icon: "settings" as const },
          ].map((a) => (
            <Pressable key={a.label} accessibilityRole="button" className="h-[72px] flex-1 items-center justify-center gap-1 rounded-3xl border border-border bg-card active:opacity-80">
              <Icon name={a.icon} className="size-5 text-foreground" />
              <Text className="text-[13px] font-semibold text-card-foreground">{a.label}</Text>
            </Pressable>
          ))}
        </View>

        <Text accessibilityRole="header" className="mt-6 text-lg font-bold text-foreground">Recent</Text>
        <View className="mt-1">
          {card.payments.map((p) => (
            <Pressable key={p.id} accessibilityRole="button" accessibilityLabel={`${p.merchant}, ${p.when}, ${money(p.amount, currency)}`} onPress={() => onPaymentPress?.(p.id)} className="min-h-[60px] flex-row items-center gap-3 active:opacity-70">
              <View className="size-11 items-center justify-center rounded-full bg-muted">
                <Text className="text-[13px] font-bold text-foreground">{initialsOf(p.merchant)}</Text>
              </View>
              <View className="flex-1">
                <Text numberOfLines={1} className="text-[15px] font-semibold text-foreground">{p.merchant}</Text>
                <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{p.when}</Text>
              </View>
              <Text className="text-[15px] font-semibold text-foreground">-{money(p.amount, currency)}</Text>
            </Pressable>
          ))}
        </View>
      </ScrollView>
    </View>
  )
}
