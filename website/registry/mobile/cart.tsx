// designlang mobile: Cart.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons and drawings in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type CartArt = "mug" | "lamp" | "plant" | "candle"

export type CartItem = {
  id: string
  name: string
  /** The chosen size, colour or finish, on one line. */
  option: string
  /** The price of one, as a number: 28.5. */
  price: number
  quantity: number
  /** Which drawing stands in for the product photo. */
  art: CartArt
}

export type CartProps = {
  title?: string
  /** What is in the bag. The screen does not keep this itself: change it in the callbacks. */
  items?: CartItem[]
  /** Written before every amount. */
  currency?: string
  /** The delivery charge. 0 shows as "Free". */
  delivery?: number
  /** The one code the field accepts, and the share of the subtotal it takes off. */
  promo?: { code: string; percentOff: number }
  /** A line under the promo field, such as a code to try. */
  promoHint?: string
  /** The most of one item a person can order. */
  maxQuantity?: number
  onQuantityChange?: (id: string, quantity: number) => void
  onRemove?: (id: string) => void
  /** Called with the amount to pay. */
  onCheckout?: (amount: number) => void
  onBack?: () => void
  /** The button on the empty state. */
  onBrowse?: () => void
}

const DEFAULT_ITEMS: CartItem[] = [
  { id: "mug", name: "Stoneware mug", option: "Oat glaze, 350 ml", price: 24, quantity: 2, art: "mug" },
  { id: "lamp", name: "Arc desk lamp", option: "Brushed steel", price: 89, quantity: 1, art: "lamp" },
  { id: "candle", name: "Cedar candle", option: "Large, 60 hours", price: 32.5, quantity: 1, art: "candle" },
]

const money = (amount: number, currency: string) => {
  const [whole, cents] = amount.toFixed(2).split(".")
  return `${currency}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`
}

// The product pictures, drawn on a 64 by 64 grid so they take the theme's colours.
function ProductArt({ art }: { art: CartArt }) {
  return (
    <View className="size-24 items-center justify-center rounded-3xl bg-muted">
      <Svg viewBox="0 0 64 64" fill="none" className="size-[76px]" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {art === "mug" ? (
          <>
            <Path d="M25 9c-2.500 3 2.500 4.500 0 8" className="stroke-muted-foreground" strokeWidth={2.5} strokeLinecap="round" />
            <Path d="M34 9c-2.500 3 2.500 4.500 0 8" className="stroke-muted-foreground" strokeWidth={2.5} strokeLinecap="round" />
            <Path d="M43 29h3.500a6 6 0 0 1 0 12H43" className="stroke-primary" strokeWidth={4} strokeLinecap="round" />
            <Rect x={15} y={23} width={29} height={28} rx={6} className="fill-primary" />
            <Rect x={15} y={31} width={29} height={4} className="fill-primary-foreground" opacity={0.45} />
            <Rect x={11} y={54} width={37} height={3} rx={1.5} className="fill-border" />
          </>
        ) : null}
        {art === "lamp" ? (
          <>
            <Path d="M23 12h18l7 21H16z" className="fill-primary" strokeLinejoin="round" />
            <Path d="M19 33h26" className="stroke-primary-foreground" strokeWidth={2} opacity={0.45} />
            <Rect x={30.5} y={33} width={3} height={19} className="fill-foreground" />
            <Rect x={21} y={51} width={22} height={5} rx={2.5} className="fill-foreground" />
            <Circle cx={32} cy={38} r={2.5} className="fill-muted-foreground" />
          </>
        ) : null}
        {art === "plant" ? (
          <>
            <Path d="M32 40c0-11-4.500-17-13-19 0 11 4.500 17 13 19z" className="fill-foreground" opacity={0.75} />
            <Path d="M32 40c0-13 4.500-21 13-23 0 13-4.500 21-13 23z" className="fill-foreground" />
            <Path d="M32 40V26" className="stroke-muted-foreground" strokeWidth={2} strokeLinecap="round" />
            <Path d="M21 40h22l-3 15H24z" className="fill-primary" />
            <Rect x={19} y={38} width={26} height={5} rx={2.5} className="fill-primary" />
          </>
        ) : null}
        {art === "candle" ? (
          <>
            <Path d="M32 8c3.500 4.500 4.500 6.500 4.500 9a4.500 4.500 0 0 1-9 0c0-2.500 1-4.500 4.500-9z" className="fill-foreground" />
            <Path d="M32 28v-5" className="stroke-muted-foreground" strokeWidth={2} strokeLinecap="round" />
            <Rect x={19} y={28} width={26} height={27} rx={5} className="fill-primary" />
            <Rect x={25} y={36} width={14} height={10} rx={2} className="fill-primary-foreground" opacity={0.9} />
            <Rect x={28} y={39.500} width={8} height={1.5} rx={0.75} className="fill-primary" />
            <Rect x={29.500} y={42.500} width={5} height={1.5} rx={0.75} className="fill-primary" />
          </>
        ) : null}
      </Svg>
    </View>
  )
}

export function Cart({
  title = "Your bag",
  items = DEFAULT_ITEMS,
  currency = "$",
  delivery = 6,
  promo = { code: "FIELD10", percentOff: 10 },
  promoHint,
  maxQuantity = 9,
  onQuantityChange,
  onRemove,
  onCheckout,
  onBack,
  onBrowse,
}: CartProps) {
  const [code, setCode] = React.useState("")
  const [applied, setApplied] = React.useState(false)
  const [problem, setProblem] = React.useState<string | undefined>()

  const count = items.reduce((sum, item) => sum + item.quantity, 0)
  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  const discount = applied ? Math.round(subtotal * promo.percentOff) / 100 : 0
  const amount = subtotal - discount + delivery

  const apply = () => {
    if (code.trim().toUpperCase() === promo.code.toUpperCase()) {
      setApplied(true)
      setProblem(undefined)
    } else {
      setProblem(code.trim() ? "That code is not valid. Check the spelling and try again." : "Enter a promo code first.")
    }
  }

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-2 px-5 pb-3 pt-2">
        {onBack ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="-ml-2 size-11 items-center justify-center rounded-full active:bg-muted">
            <Icon name="chevron-left" className="size-6 text-foreground" />
          </Pressable>
        ) : null}
        <Text accessibilityRole="header" className="flex-1 text-[30px] font-bold leading-9 text-foreground">{title}</Text>
        {items.length ? (
          <View className="rounded-full bg-secondary px-3 py-1.5">
            <Text className="text-sm font-semibold text-secondary-foreground">{count === 1 ? "1 item" : `${count} items`}</Text>
          </View>
        ) : null}
      </View>

      {items.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8 pb-16">
          <View className="size-36 items-center justify-center rounded-full bg-muted">
            <View className="size-24 items-center justify-center rounded-full bg-card">
              <Icon name="bag" className="size-12 text-primary" strokeWidth={1.5} />
            </View>
          </View>
          <Text accessibilityRole="header" className="mt-8 text-center text-2xl font-bold text-foreground">Your bag is empty</Text>
          <Text className="mt-2 text-center text-base leading-6 text-muted-foreground">Things you add will wait here until you are ready to check out.</Text>
          <Pressable accessibilityRole="button" onPress={onBrowse} className="mt-8 h-[52px] items-center justify-center self-stretch rounded-2xl bg-primary active:opacity-80">
            <Text className="text-base font-semibold text-primary-foreground">Browse the shop</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <ScrollView className="flex-1" contentContainerClassName="gap-4 px-5 pb-6 pt-2">
            {items.map((item, index) => (
              <View key={item.id} className={index ? "flex-row gap-4 border-t border-border pt-4" : "flex-row gap-4"}>
                <ProductArt art={item.art} />
                <View className="flex-1 justify-between">
                  <View className="flex-row">
                    <View className="flex-1 pt-1">
                      <Text numberOfLines={1} className="text-[17px] font-semibold text-foreground">{item.name}</Text>
                      <Text numberOfLines={1} className="mt-0.5 text-sm text-muted-foreground">{item.option}</Text>
                    </View>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${item.name} from the bag`} onPress={() => onRemove?.(item.id)} className="-mr-2 -mt-2 size-11 items-center justify-center rounded-full active:bg-muted">
                      <Icon name="trash" className="size-5 text-muted-foreground" />
                    </Pressable>
                  </View>
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[17px] font-bold text-foreground">{money(item.price * item.quantity, currency)}</Text>
                    <View className="flex-row items-center rounded-full border border-border bg-card">
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`One fewer ${item.name}`}
                        accessibilityState={{ disabled: item.quantity <= 1 }}
                        disabled={item.quantity <= 1}
                        onPress={() => onQuantityChange?.(item.id, item.quantity - 1)}
                        className="size-11 items-center justify-center rounded-full active:opacity-60 disabled:opacity-40"
                      >
                        <Icon name="minus" className="size-4 text-foreground" strokeWidth={2.25} />
                      </Pressable>
                      <Text accessibilityLabel={`Quantity ${item.quantity}`} accessibilityLiveRegion="polite" className="w-5 text-center text-base font-semibold text-foreground">{item.quantity}</Text>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`One more ${item.name}`}
                        accessibilityState={{ disabled: item.quantity >= maxQuantity }}
                        disabled={item.quantity >= maxQuantity}
                        onPress={() => onQuantityChange?.(item.id, item.quantity + 1)}
                        className="size-11 items-center justify-center rounded-full active:opacity-60 disabled:opacity-40"
                      >
                        <Icon name="plus" className="size-4 text-foreground" strokeWidth={2.25} />
                      </Pressable>
                    </View>
                  </View>
                </View>
              </View>
            ))}

            {applied ? (
              <View className="mt-2 flex-row items-center gap-3 rounded-2xl bg-secondary py-1 pl-4 pr-2">
                <Icon name="tag" className="size-5 text-secondary-foreground" />
                <Text accessibilityLiveRegion="polite" className="flex-1 text-sm font-medium leading-5 text-secondary-foreground">{promo.code.toUpperCase()} applied: {promo.percentOff}% off</Text>
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove the code ${promo.code}`} onPress={() => { setApplied(false); setCode("") }} className="size-11 items-center justify-center rounded-full active:opacity-60">
                  <Icon name="x" className="size-5 text-secondary-foreground" />
                </Pressable>
              </View>
            ) : (
              <View className="mt-2 gap-2">
                <View className="flex-row gap-2">
                  <View className="h-[52px] flex-1 flex-row items-center gap-3 rounded-2xl border border-input bg-card px-4">
                    <Icon name="tag" className="size-5 text-muted-foreground" />
                    <TextInput
                      accessibilityLabel="Promo code"
                      value={code}
                      onChangeText={(text: string) => { setCode(text); setProblem(undefined) }}
                      placeholder="Promo code"
                      autoCapitalize="characters"
                      autoComplete="off"
                      returnKeyType="done"
                      onSubmitEditing={apply}
                      className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
                    />
                  </View>
                  <Pressable accessibilityRole="button" accessibilityLabel="Apply the promo code" onPress={apply} className="h-[52px] items-center justify-center rounded-2xl bg-secondary px-5 active:opacity-70">
                    <Text className="text-base font-semibold text-secondary-foreground">Apply</Text>
                  </Pressable>
                </View>
                {problem ? (
                  <Text accessibilityLiveRegion="polite" className="px-1 text-sm leading-5 text-foreground">{problem}</Text>
                ) : promoHint ? (
                  <Text className="px-1 text-sm leading-5 text-muted-foreground">{promoHint}</Text>
                ) : null}
              </View>
            )}

            <View className="mt-2 gap-3 rounded-3xl bg-muted p-5">
              <View className="flex-row items-center justify-between">
                <Text className="text-[15px] text-muted-foreground">Subtotal</Text>
                <Text className="text-[15px] font-medium text-foreground">{money(subtotal, currency)}</Text>
              </View>
              {applied ? (
                <View className="flex-row items-center justify-between">
                  <Text className="text-[15px] text-muted-foreground">Promo {promo.code.toUpperCase()}</Text>
                  <Text className="text-[15px] font-medium text-foreground">-{money(discount, currency)}</Text>
                </View>
              ) : null}
              <View className="flex-row items-center justify-between">
                <Text className="text-[15px] text-muted-foreground">Delivery</Text>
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
            <Pressable accessibilityRole="button" accessibilityLabel={`Check out, ${money(amount, currency)}`} onPress={() => onCheckout?.(amount)} className="h-14 flex-row items-center justify-between rounded-2xl bg-primary pl-6 pr-5 active:opacity-80">
              <Text className="text-[17px] font-semibold text-primary-foreground">Check out</Text>
              <View className="flex-row items-center gap-2">
                <Text className="text-[17px] font-semibold text-primary-foreground">{money(amount, currency)}</Text>
                <Icon name="arrow-right" className="size-5 text-primary-foreground" />
              </View>
            </Pressable>
          </View>
        </>
      )}
    </View>
  )
}
