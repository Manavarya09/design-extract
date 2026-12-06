// designlang mobile: Meal detail.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the drawn plate and the icons in ./lib/icons.
// The dish shows a photograph when it is given one, and a drawing when not.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg } from "./lib/icons"

export type MealSize = { id: string; label: string; /** Added to the base price. */ extra: number; detail: string }
export type MealExtra = { id: string; label: string; price: number }
export type MealMacro = { label: string; grams: number }

export type MealDetailProps = {
  name?: string
  /** The kitchen it comes from. */
  kitchen?: string
  description?: string
  /** The address of the dish's photograph, seen from above. */
  image?: string
  imageLabel?: string
  rating?: number
  reviews?: number
  calories?: number
  minutes?: number
  price?: number
  currency?: string
  sizes?: MealSize[]
  size?: string
  onSizeChange?: (id: string) => void
  extras?: MealExtra[]
  /** Ids of the extras picked. */
  picked?: string[]
  onToggleExtra?: (id: string) => void
  /** Protein, carbohydrate and fat, in that order. */
  macros?: MealMacro[]
  quantity?: number
  onQuantityChange?: (n: number) => void
  liked?: boolean
  onLike?: () => void
  onAdd?: () => void
  onBack?: () => void
}

const SIZES: MealSize[] = [
  { id: "regular", label: "Regular", extra: 0, detail: "450 g" },
  { id: "large", label: "Large", extra: 3, detail: "650 g" },
]

const EXTRAS: MealExtra[] = [
  { id: "avocado", label: "Avocado", price: 2 },
  { id: "egg", label: "Soft egg", price: 1.5 },
  { id: "feta", label: "Feta", price: 1.5 },
  { id: "seeds", label: "Toasted seeds", price: 1 },
]

const MACROS: MealMacro[] = [
  { label: "Protein", grams: 24 },
  { label: "Carbs", grams: 48 },
  { label: "Fat", grams: 18 },
]

const money = (n: number, c: string) => `${c}${n.toFixed(2)}`

// A bowl seen from above, for when there is no photograph.
function Plate() {
  return (
    <Svg viewBox="0 0 100 100" className="h-full w-full">
      <Circle cx={50} cy={50} r={50} className="fill-card" />
      <Circle cx={50} cy={50} r={40} className="fill-muted" />
      <Path d="M50 14a36 36 0 0 1 34 24L50 50z" className="fill-primary" />
      <Path d="M84 38a36 36 0 0 1-14 42L50 50z" className="fill-foreground" opacity={0.8} />
      <Path d="M70 80a36 36 0 0 1-44 0L50 50z" className="fill-muted-foreground" />
      <Path d="M26 80a36 36 0 0 1-8-46L50 50z" className="fill-primary" opacity={0.55} />
      <Path d="M18 34a36 36 0 0 1 32-20V50z" className="fill-border" />
      <Circle cx={50} cy={50} r={11} className="fill-background" />
    </Svg>
  )
}

export function MealDetail({
  name = "Green harvest bowl",
  kitchen = "Tallgrass Bowls",
  description = "Roast squash, kale, farro and pickled onion, with a lemon and tahini dressing.",
  image,
  imageLabel,
  rating = 4.8,
  reviews = 212,
  calories = 540,
  minutes = 15,
  price = 11.5,
  currency = "$",
  sizes = SIZES,
  size = "regular",
  onSizeChange,
  extras = EXTRAS,
  picked = [],
  onToggleExtra,
  macros = MACROS,
  quantity = 1,
  onQuantityChange,
  liked = false,
  onLike,
  onAdd,
  onBack,
}: MealDetailProps) {
  const chosen = sizes.find((s) => s.id === size) ?? sizes[0]
  const each = price + (chosen?.extra ?? 0) + extras.filter((e) => picked.includes(e.id)).reduce((sum, e) => sum + e.price, 0)
  const total = each * quantity
  const grams = macros.reduce((sum, m) => sum + m.grams, 0) || 1
  const SHADES = ["bg-primary", "bg-foreground", "bg-muted-foreground"]

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="h-[210px] rounded-b-[44px] bg-primary">
          <View className="flex-row justify-between px-4 pt-1">
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full bg-background active:opacity-80">
              <Icon name="chevron-left" className="size-6 text-foreground" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={liked ? "Remove from favourites" : "Add to favourites"} onPress={onLike} className="size-11 items-center justify-center rounded-full bg-background active:opacity-80">
              <Icon name="heart" filled={liked} className={liked ? "size-[22px] text-primary" : "size-[22px] text-foreground"} />
            </Pressable>
          </View>
        </View>
        <View className="-mt-[150px] items-center">
          <View className="size-[236px] rounded-full bg-background p-2 shadow-2xl">
            {image ? (
              <Image source={{ uri: image }} accessibilityLabel={imageLabel ?? name} className="h-full w-full rounded-full" />
            ) : (
              <View accessibilityRole="image" accessibilityLabel={name} className="h-full w-full overflow-hidden rounded-full">
                <Plate />
              </View>
            )}
          </View>
        </View>

        <View className="px-5 pt-5">
          <View className="flex-row items-start gap-3">
            <View className="flex-1">
              <Text className="text-[13px] font-medium text-muted-foreground">{kitchen}</Text>
              <Text accessibilityRole="header" className="text-[28px] font-bold leading-8 tracking-tight text-foreground">{name}</Text>
            </View>
            <Text className="pt-5 text-[22px] font-bold tracking-tight text-foreground">{money(price, currency)}</Text>
          </View>

          <View className="mt-4 flex-row rounded-3xl border border-border py-3">
            {[
              { icon: "star" as const, value: rating.toFixed(1), label: `${reviews} reviews`, filled: true },
              { icon: "flame" as const, value: `${calories}`, label: "kcal" },
              { icon: "clock" as const, value: `${minutes} min`, label: "to make" },
            ].map((f, i) => (
              <View key={f.label} className={i ? "flex-1 items-center border-l border-border" : "flex-1 items-center"}>
                <View className="flex-row items-center gap-1">
                  <Icon name={f.icon} filled={f.filled} className="size-4 text-primary" />
                  <Text className="text-[15px] font-bold text-foreground">{f.value}</Text>
                </View>
                <Text className="text-xs text-muted-foreground">{f.label}</Text>
              </View>
            ))}
          </View>

          <Text className="mt-4 text-[15px] leading-[22px] text-muted-foreground">{description}</Text>

          <Text accessibilityRole="header" className="mt-6 text-[17px] font-bold text-foreground">Size</Text>
          <View accessibilityRole="radiogroup" className="mt-2 flex-row gap-2">
            {sizes.map((s) => {
              const on = s.id === chosen?.id
              return (
                <Pressable key={s.id} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${s.label}, ${s.detail}${s.extra ? `, add ${money(s.extra, currency)}` : ""}`} onPress={() => onSizeChange?.(s.id)} className={on ? "min-h-[60px] flex-1 justify-center rounded-2xl border-2 border-foreground px-4" : "min-h-[60px] flex-1 justify-center rounded-2xl border border-border px-4 active:bg-muted"}>
                  <View className="flex-row items-center justify-between">
                    <Text className="text-[15px] font-semibold text-foreground">{s.label}</Text>
                    <Text className="text-[13px] font-medium text-muted-foreground">{s.extra ? `+${money(s.extra, currency)}` : "Included"}</Text>
                  </View>
                  <Text className="text-xs text-muted-foreground">{s.detail}</Text>
                </Pressable>
              )
            })}
          </View>

          <Text accessibilityRole="header" className="mt-6 text-[17px] font-bold text-foreground">Add to it</Text>
          <View className="mt-2 flex-row flex-wrap gap-2">
            {extras.map((e) => {
              const on = picked.includes(e.id)
              return (
                <Pressable key={e.id} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${e.label}, ${money(e.price, currency)}`} onPress={() => onToggleExtra?.(e.id)} className={on ? "h-11 flex-row items-center gap-1.5 rounded-full bg-foreground pl-3 pr-4" : "h-11 flex-row items-center gap-1.5 rounded-full border border-border pl-3 pr-4 active:bg-muted"}>
                  <Icon name={on ? "check" : "plus"} strokeWidth={2.25} className={on ? "size-4 text-background" : "size-4 text-foreground"} />
                  <Text className={on ? "text-sm font-semibold text-background" : "text-sm font-medium text-foreground"}>{e.label}</Text>
                  <Text className={on ? "text-sm text-background" : "text-sm text-muted-foreground"}>{money(e.price, currency)}</Text>
                </Pressable>
              )
            })}
          </View>

          <View className="mt-6 rounded-3xl bg-card p-4">
            <View className="flex-row items-baseline justify-between">
              <Text accessibilityRole="header" className="text-[15px] font-semibold text-card-foreground">In one bowl</Text>
              <Text className="text-xs text-muted-foreground">{grams} g of macros</Text>
            </View>
            <View className="mt-3 h-2.5 flex-row gap-1" accessibilityRole="image" accessibilityLabel={macros.map((m) => `${m.label} ${m.grams} grams`).join(", ")}>
              {macros.map((m, i) => (
                <View key={m.label} className={`h-2.5 rounded-full ${SHADES[i % 3]}`} style={{ flex: m.grams }} />
              ))}
            </View>
            <View className="mt-3 flex-row">
              {macros.map((m, i) => (
                <View key={m.label} className="flex-1 flex-row items-center gap-2">
                  <View className={`size-2.5 rounded-full ${SHADES[i % 3]}`} />
                  <Text className="text-[13px] text-muted-foreground">{m.label}</Text>
                  <Text className="text-[13px] font-semibold text-card-foreground">{m.grams}g</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      <View className="flex-row items-center gap-3 border-t border-border px-5 pb-2 pt-3">
        <View className="h-14 flex-row items-center rounded-full border border-border">
          <Pressable accessibilityRole="button" accessibilityLabel="One fewer" disabled={quantity <= 1} onPress={() => onQuantityChange?.(quantity - 1)} className="size-14 items-center justify-center rounded-full active:bg-muted disabled:opacity-60">
            <Icon name="minus" strokeWidth={2.25} className="size-5 text-foreground" />
          </Pressable>
          <Text accessibilityLiveRegion="polite" accessibilityLabel={`Quantity ${quantity}`} className="w-5 text-center text-base font-bold text-foreground">{quantity}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="One more" onPress={() => onQuantityChange?.(quantity + 1)} className="size-14 items-center justify-center rounded-full active:bg-muted">
            <Icon name="plus" strokeWidth={2.25} className="size-5 text-foreground" />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Add to bag, ${money(total, currency)}`} onPress={onAdd} className="h-14 flex-1 flex-row items-center justify-between gap-3 rounded-full bg-foreground pl-5 pr-5 active:opacity-80">
          <Text className="text-base font-semibold text-background">Add to bag</Text>
          <Text className="text-base font-bold text-background">{money(total, currency)}</Text>
        </Pressable>
      </View>
    </View>
  )
}
