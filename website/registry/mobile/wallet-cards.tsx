// designlang mobile: Wallet cards.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon } from "./lib/icons"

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
  primary: { bg: "bg-primary", ink: "text-primary-foreground", line: "bg-primary-foreground", edge: "border-primary-foreground" },
  secondary: { bg: "bg-secondary", ink: "text-secondary-foreground", line: "bg-secondary-foreground", edge: "border-secondary-foreground" },
  foreground: { bg: "bg-foreground", ink: "text-background", line: "bg-background", edge: "border-background" },
  accent: { bg: "bg-accent", ink: "text-accent-foreground", line: "bg-accent-foreground", edge: "border-accent-foreground" },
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
  const [frontId, setFrontId] = React.useState(initialCardId ?? cards[0]?.id)
  // Back to front. Pressing a card moves it to the end, which draws it last.
  const [order, setOrder] = React.useState(() => {
    const ids = cards.map((card) => card.id).reverse()
    return frontId ? [...ids.filter((id) => id !== frontId), frontId] : ids
  })
  const [frozen, setFrozen] = React.useState<string[]>(initialFrozen)

  const front = cards.find((card) => card.id === frontId) ?? cards[0]
  const isFrozen = front ? frozen.includes(front.id) : false
  const share = front ? Math.min(100, Math.round((front.spent / front.limit) * 100)) : 0

  const bringForward = (id: string) => {
    setOrder([...order.filter((other) => other !== id), id])
    setFrontId(id)
    onCardChange?.(id)
  }
  const toggleFreeze = () => {
    if (!front) return
    setFrozen(isFrozen ? frozen.filter((id) => id !== front.id) : [...frozen, front.id])
    onFreezeChange?.(front.id, !isFrozen)
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center justify-between px-5 pb-2 pt-3">
        <Text accessibilityRole="header" className="text-[30px] font-bold leading-10 text-foreground">{title}</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Add a card" onPress={onAddCard} className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-muted">
          <Icon name="plus" className="size-5 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-8 pt-2">
        {/* The stack. Each card after the first is pulled up over the one before, leaving its top strip showing. */}
        <View>
          {order.map((id, index) => {
            const card = cards.find((item) => item.id === id)
            if (!card) return null
            const tone = TONES[card.tone]
            const atFront = card.id === front?.id
            const cold = frozen.includes(card.id)
            return (
              <Pressable
                key={card.id}
                accessibilityRole="button"
                accessibilityLabel={`${card.label} ${card.kind.toLowerCase()} card ending ${card.last4}${cold ? ", frozen" : ""}`}
                accessibilityState={{ selected: atFront }}
                onPress={() => bringForward(card.id)}
                className={`h-[196px] rounded-3xl border border-border px-5 active:opacity-90 ${tone.bg} ${index > 0 ? "-mt-[144px]" : ""}`}
              >
                <View className="h-[52px] flex-row items-center justify-between">
                  <Text className={`text-base font-semibold ${tone.ink}`}>{card.label}</Text>
                  <View className="flex-row items-center gap-1.5">
                    {cold && !atFront ? <Icon name="lock" className={`size-4 ${tone.ink}`} strokeWidth={2} /> : null}
                    <Text className={`text-sm font-medium ${tone.ink}`}>{atFront ? card.kind : `•••• ${card.last4}`}</Text>
                  </View>
                </View>

                <View className="mt-2 flex-row items-center justify-between">
                  {/* The chip. */}
                  <View className={`h-8 w-11 justify-between rounded-lg border-2 py-1.5 ${tone.edge}`}>
                    <View className={`h-0.5 opacity-60 ${tone.line}`} />
                    <View className={`h-0.5 opacity-60 ${tone.line}`} />
                    <View className={`h-0.5 opacity-60 ${tone.line}`} />
                    <View className={`absolute inset-y-0 left-3.5 w-0.5 opacity-60 ${tone.line}`} />
                  </View>
                  {cold ? (
                    <View className={`h-7 flex-row items-center gap-1.5 rounded-full border px-2.5 ${tone.edge}`}>
                      <Icon name="lock" className={`size-3.5 ${tone.ink}`} strokeWidth={2} />
                      <Text className={`text-xs font-semibold ${tone.ink}`}>Frozen</Text>
                    </View>
                  ) : null}
                </View>

                <Text className={`mt-4 text-[20px] font-semibold leading-7 tracking-widest ${tone.ink}`}>•••• •••• •••• {card.last4}</Text>

                <View className="mt-3 flex-row items-end justify-between">
                  <View className="flex-1">
                    <Text numberOfLines={1} className={`text-sm font-medium ${tone.ink}`}>{card.holder}</Text>
                    <Text className={`text-xs ${tone.ink}`}>Expires {card.expires}</Text>
                  </View>
                  {/* A made-up network mark: two rings. */}
                  <View className="flex-row">
                    <View className={`size-7 rounded-full border-2 ${tone.edge}`} />
                    <View className={`-ml-3 size-7 rounded-full border-2 ${tone.edge}`} />
                  </View>
                </View>
              </Pressable>
            )
          })}
        </View>

        {front ? (
          <>
            <View className="mt-6 rounded-3xl border border-border bg-card p-5">
              <View className="flex-row items-baseline justify-between">
                <Text accessibilityRole="header" className="text-lg font-semibold text-foreground">{front.label} card</Text>
                <Text accessibilityLiveRegion="polite" className="text-sm text-muted-foreground">{front.kind} · •••• {front.last4}</Text>
              </View>
              <Text className="mt-4 text-[13px] font-medium text-muted-foreground">Spent this month</Text>
              <View className="mt-1 flex-row items-baseline gap-2">
                <Text className="text-[28px] font-bold leading-9 text-foreground">{money(front.spent, currency)}</Text>
                <Text className="text-sm text-muted-foreground">of {money(front.limit, currency)}</Text>
              </View>
              <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: 100, now: share }} className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <View className="h-2 rounded-full bg-primary" style={{ width: `${share}%` }} />
              </View>

              <Pressable accessibilityRole="switch" accessibilityLabel="Freeze card" accessibilityState={{ checked: isFrozen }} onPress={toggleFreeze} className="-mb-2 mt-4 min-h-[60px] flex-row items-center gap-3 border-t border-border pt-2 active:opacity-70">
                <View className="size-10 items-center justify-center rounded-full bg-muted">
                  <Icon name="lock" className="size-5 text-foreground" />
                </View>
                <View className="flex-1">
                  <Text className="text-base font-semibold text-foreground">Freeze card</Text>
                  <Text className="text-[13px] text-muted-foreground">{isFrozen ? "New payments are blocked" : "Block new payments"}</Text>
                </View>
                <View className={isFrozen ? "h-8 w-[52px] items-end justify-center rounded-full bg-primary px-0.5" : "h-8 w-[52px] items-start justify-center rounded-full border border-border bg-muted px-0.5"}>
                  <View className={isFrozen ? "size-7 rounded-full bg-primary-foreground" : "size-7 rounded-full border border-border bg-background"} />
                </View>
              </Pressable>
            </View>

            <Text accessibilityRole="header" className="mt-7 text-lg font-semibold text-foreground">Recent payments</Text>
            <View className="mt-1">
              {front.payments.map((payment, index) => (
                <Pressable key={payment.id} accessibilityRole="button" onPress={() => onPaymentPress?.(payment.id)} className={index > 0 ? "min-h-[64px] flex-row items-center gap-3 border-t border-border active:opacity-70" : "min-h-[64px] flex-row items-center gap-3 active:opacity-70"}>
                  <View className="size-11 items-center justify-center rounded-full bg-secondary">
                    <Text className="text-sm font-semibold text-secondary-foreground">{initialsOf(payment.merchant)}</Text>
                  </View>
                  <View className="flex-1">
                    <Text numberOfLines={1} className="text-base font-medium text-foreground">{payment.merchant}</Text>
                    <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{payment.when}</Text>
                  </View>
                  <Text className="text-base font-semibold text-foreground">-{money(payment.amount, currency)}</Text>
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>
    </View>
  )
}
