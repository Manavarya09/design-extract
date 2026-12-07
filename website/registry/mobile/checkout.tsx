// designlang mobile: Checkout.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons and drawings in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Rect, Svg } from "./lib/icons"

export type CheckoutAddress = {
  name: string
  /** The street, then the town and postcode: one string per line. */
  lines: string[]
}

export type CheckoutSpeed = {
  id: string
  label: string
  /** When it arrives, in words. */
  detail: string
  /** The charge as a number. 0 shows as "Free". */
  price: number
}

export type CheckoutMethod = {
  id: string
  /** The card's name, such as "Northbank Debit". */
  label: string
  lastFour: string
  /** The expiry date as printed on the card: "08/29". */
  expires: string
  /** Which of the two card drawings to use. */
  look?: "bright" | "dark"
}

export type CheckoutProps = {
  title?: string
  address?: CheckoutAddress
  speeds?: CheckoutSpeed[]
  methods?: CheckoutMethod[]
  /** The speed and card picked when the screen opens. Each falls back to the first. */
  defaultSpeedId?: string
  defaultMethodId?: string
  /** How many things are in the order, for the summary line. */
  itemCount?: number
  /** The price of the items before delivery. */
  subtotal?: number
  /** Written before every amount. */
  currency?: string
  /** Show the pay button as waiting, and stop a second press. */
  busy?: boolean
  /** Called with the choices and the amount to charge. */
  onPay?: (order: { speedId: string; methodId: string; amount: number }) => void
  onChangeAddress?: () => void
  /** Show an "Add a card" row under the cards. Leave out to hide it. */
  onAddCard?: () => void
  onBack?: () => void
}

const DEFAULT_ADDRESS: CheckoutAddress = { name: "Imani Okafor", lines: ["14 Larch Lane, Flat 3", "Westmere, WM4 2QT"] }

const DEFAULT_SPEEDS: CheckoutSpeed[] = [
  { id: "standard", label: "Standard", detail: "Arrives in 3 to 5 days", price: 0 },
  { id: "express", label: "Express", detail: "Arrives tomorrow by 6 pm", price: 6 },
  { id: "evening", label: "This evening", detail: "Between 7 and 9 pm today", price: 12 },
]

const DEFAULT_METHODS: CheckoutMethod[] = [
  { id: "debit", label: "Northbank Debit", lastFour: "4821", expires: "08/29", look: "bright" },
  { id: "credit", label: "Corvid Credit", lastFour: "0357", expires: "02/28", look: "dark" },
]

const money = (amount: number, currency: string) => {
  const [whole, cents] = amount.toFixed(2).split(".")
  return `${currency}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`
}

// The round mark at the start of a row that can be picked.
function Mark({ on }: { on: boolean }) {
  return (
    <View className={on ? "size-6 items-center justify-center rounded-full border-2 border-primary bg-primary" : "size-6 rounded-full border-2 border-input bg-card"}>
      {on ? <Icon name="check" className="size-3.5 text-primary-foreground" strokeWidth={3} /> : null}
    </View>
  )
}

// A small bank card with its chip, drawn so it takes the theme's colours.
function CardArt({ look }: { look: "bright" | "dark" }) {
  const bright = look === "bright"
  return (
    <Svg viewBox="0 0 48 32" fill="none" className="h-8 w-12" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Rect x={0.5} y={0.5} width={47} height={31} rx={6} className={bright ? "fill-primary stroke-border" : "fill-foreground stroke-border"} />
      <Rect x={6} y={8} width={10} height={8} rx={2} className={bright ? "fill-primary-foreground" : "fill-background"} opacity={0.9} />
      <Rect x={6} y={21.5} width={16} height={3} rx={1.5} className={bright ? "fill-primary-foreground" : "fill-background"} opacity={0.55} />
      <Circle cx={35} cy={22.5} r={5} className={bright ? "fill-primary-foreground" : "fill-background"} opacity={0.45} />
      <Circle cx={40} cy={22.5} r={5} className={bright ? "fill-primary-foreground" : "fill-background"} opacity={0.75} />
    </Svg>
  )
}

export function Checkout({
  title = "Checkout",
  address = DEFAULT_ADDRESS,
  speeds = DEFAULT_SPEEDS,
  methods = DEFAULT_METHODS,
  defaultSpeedId,
  defaultMethodId,
  itemCount = 4,
  subtotal = 169.5,
  currency = "$",
  busy = false,
  onPay,
  onChangeAddress,
  onAddCard,
  onBack,
}: CheckoutProps) {
  const [speedId, setSpeedId] = React.useState(defaultSpeedId ?? speeds[0]?.id ?? "")
  const [methodId, setMethodId] = React.useState(defaultMethodId ?? methods[0]?.id ?? "")

  const speed = speeds.find((s) => s.id === speedId)
  const delivery = speed?.price ?? 0
  const amount = subtotal + delivery

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-2 px-5 pb-2 pt-2">
        {onBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="-ml-2 size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="chevron-left" className="size-6 text-foreground" />
          </Pressable>
        ) : null}
        <Text accessibilityRole="header" className="flex-1 text-[30px] font-bold leading-9 text-foreground">{title}</Text>
        <View className="flex-row items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5">
          <Icon name="lock" className="size-4 text-secondary-foreground" />
          <Text className="text-sm font-semibold text-secondary-foreground">Secure</Text>
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-2">
        <Text accessibilityRole="header" className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Deliver to</Text>
        <View className="mt-2 flex-row items-center gap-3 rounded-3xl border border-border bg-card py-3 pl-4 pr-2">
          <View className="size-11 items-center justify-center rounded-full bg-secondary">
            <Icon name="pin" className="size-5 text-secondary-foreground" />
          </View>
          <View className="flex-1">
            <Text numberOfLines={1} className="text-base font-semibold text-card-foreground">{address.name}</Text>
            {address.lines.map((line) => (
              <Text key={line} numberOfLines={1} className="text-sm leading-5 text-muted-foreground">{line}</Text>
            ))}
          </View>
          <Pressable accessibilityRole="link" accessibilityLabel="Change the delivery address" onPress={onChangeAddress} className="min-h-11 min-w-11 items-center justify-center px-2 active:opacity-60">
            <Text className="text-sm font-semibold text-foreground underline">Change</Text>
          </Pressable>
        </View>

        <Text accessibilityRole="header" className="mt-6 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Delivery speed</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Delivery speed" className="mt-2 overflow-hidden rounded-3xl border border-border bg-card">
          {speeds.map((item, index) => {
            const on = item.id === speedId
            return (
              <Pressable
                key={item.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                onPress={() => setSpeedId(item.id)}
                className={index ? "min-h-16 flex-row items-center gap-3 border-t border-border px-4 py-3 active:bg-muted" : "min-h-16 flex-row items-center gap-3 px-4 py-3 active:bg-muted"}
              >
                <Mark on={on} />
                <View className="flex-1">
                  <Text className="text-base font-semibold text-card-foreground">{item.label}</Text>
                  <Text className="text-sm leading-5 text-muted-foreground">{item.detail}</Text>
                </View>
                <Text className="text-[15px] font-semibold text-card-foreground">{item.price ? money(item.price, currency) : "Free"}</Text>
              </Pressable>
            )
          })}
        </View>

        <Text accessibilityRole="header" className="mt-6 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Pay with</Text>
        <View className="mt-2 overflow-hidden rounded-3xl border border-border bg-card">
          <View accessibilityRole="radiogroup" accessibilityLabel="Payment method">
            {methods.map((item, index) => {
              const on = item.id === methodId
              return (
                <Pressable
                  key={item.id}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: on }}
                  accessibilityLabel={`${item.label}, ending in ${item.lastFour}, expires ${item.expires}`}
                  onPress={() => setMethodId(item.id)}
                  className={index ? "min-h-16 flex-row items-center gap-3 border-t border-border px-4 py-3 active:bg-muted" : "min-h-16 flex-row items-center gap-3 px-4 py-3 active:bg-muted"}
                >
                  <Mark on={on} />
                  <CardArt look={item.look ?? (index % 2 ? "dark" : "bright")} />
                  <View className="flex-1">
                    <Text numberOfLines={1} className="text-base font-semibold text-card-foreground">{item.label}</Text>
                    <Text numberOfLines={1} className="text-sm leading-5 text-muted-foreground">Ending in {item.lastFour}, expires {item.expires}</Text>
                  </View>
                </Pressable>
              )
            })}
          </View>
          {onAddCard ? (
            <Pressable accessibilityRole="button" onPress={onAddCard} className="min-h-14 flex-row items-center gap-3 border-t border-border px-4 active:bg-muted">
              <View className="size-6 items-center justify-center">
                <Icon name="plus" className="size-5 text-foreground" />
              </View>
              <Text className="flex-1 text-base font-medium text-card-foreground">Add a card</Text>
              <Icon name="chevron-right" className="size-5 text-muted-foreground" />
            </Pressable>
          ) : null}
        </View>

        <Text accessibilityRole="header" className="mt-6 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Order summary</Text>
        <View className="mt-2 gap-3 rounded-3xl bg-muted p-5">
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] text-muted-foreground">{itemCount === 1 ? "1 item" : `${itemCount} items`}</Text>
            <Text className="text-[15px] font-medium text-foreground">{money(subtotal, currency)}</Text>
          </View>
          <View className="flex-row items-center justify-between">
            <Text className="text-[15px] text-muted-foreground">{speed ? `${speed.label} delivery` : "Delivery"}</Text>
            <Text className="text-[15px] font-medium text-foreground">{delivery ? money(delivery, currency) : "Free"}</Text>
          </View>
          <View className="h-px bg-border" />
          <View className="flex-row items-center justify-between">
            <Text className="text-[17px] font-bold text-foreground">Total</Text>
            <Text accessibilityLiveRegion="polite" className="text-[17px] font-bold text-foreground">{money(amount, currency)}</Text>
          </View>
        </View>
      </ScrollView>

      <View className="border-t border-border bg-background px-5 pb-5 pt-3">
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy, disabled: busy }}
          disabled={busy}
          onPress={() => onPay?.({ speedId, methodId, amount })}
          className="h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-primary active:opacity-80 disabled:opacity-60"
        >
          {busy ? (
            <View className="flex-row items-center gap-1">
              <View className="size-1.5 rounded-full bg-primary-foreground" />
              <View className="size-1.5 rounded-full bg-primary-foreground opacity-70" />
              <View className="size-1.5 rounded-full bg-primary-foreground opacity-40" />
            </View>
          ) : (
            <Icon name="lock" className="size-5 text-primary-foreground" />
          )}
          <Text className="text-[17px] font-semibold text-primary-foreground">{busy ? "Paying, one moment" : `Pay ${money(amount, currency)}`}</Text>
        </Pressable>
      </View>
    </View>
  )
}
