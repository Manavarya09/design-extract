// designlang mobile: Product detail.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the drawn lamp.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg } from "./lib/icons"

type Paint = "primary" | "foreground" | "accent" | "secondary"

export type ProductColour = {
  id: string
  name: string
  /** The theme colour that paints the swatch and the lamp's shade. */
  paint: Paint
}

export type ProductSize = {
  id: string
  label: string
  /** A second line under the label, such as a height. */
  note?: string
  /** Shown dimmed and cannot be picked. */
  soldOut?: boolean
}

export type ProductDetailProps = {
  brand?: string
  name?: string
  /** The price of one, as a number. The bar shows it times the quantity. */
  price?: number
  currency?: string
  rating?: number
  reviewCount?: number
  colours?: ProductColour[]
  sizes?: ProductSize[]
  description?: string
  /** The ids picked when the screen opens. Default to the first of each. */
  defaultColourId?: string
  defaultSizeId?: string
  defaultFavourite?: boolean
  /** Show the button as done for a moment after a press. */
  added?: boolean
  onAddToBag?: (order: { colourId: string; sizeId: string; quantity: number }) => void
  onFavouriteChange?: (favourite: boolean) => void
  onBack?: () => void
  onShare?: () => void
}

const SWATCH: Record<Paint, string> = { primary: "bg-primary", foreground: "bg-foreground", accent: "bg-accent", secondary: "bg-secondary" }
const SHADE: Record<Paint, string> = { primary: "fill-primary", foreground: "fill-foreground", accent: "fill-accent", secondary: "fill-secondary" }

const COLOURS: ProductColour[] = [
  { id: "signal", name: "Signal", paint: "primary" },
  { id: "ink", name: "Ink", paint: "foreground" },
  { id: "chalk", name: "Chalk", paint: "secondary" },
]

const SIZES: ProductSize[] = [
  { id: "s", label: "Small", note: "32 cm" },
  { id: "m", label: "Medium", note: "44 cm" },
  { id: "l", label: "Large", note: "58 cm" },
  { id: "xl", label: "Floor", note: "140 cm", soldOut: true },
]

// The product picture: a table lamp whose shade takes the picked colour.
function Lamp({ paint, label }: { paint: Paint; label: string }) {
  return (
    <Svg viewBox="0 0 320 300" className="h-full w-full" accessibilityRole="image" accessibilityLabel={label}>
      <Circle cx="160" cy="146" r="118" className="fill-card" />
      <Path d="M36 252h248" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-border" />
      <Path d="M160 226c-34 0-56 10-56 26h112c0-16-22-26-56-26z" strokeWidth="3" strokeLinejoin="round" className="fill-foreground stroke-foreground" />
      <Path d="M160 150v78" fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-foreground" />
      <Path d="M140 150a20 20 0 0 0 40 0z" strokeWidth="3" strokeLinejoin="round" className="fill-background stroke-foreground" />
      <Path d="M124 54h72l30 96H94z" strokeWidth="3" strokeLinejoin="round" className={`stroke-foreground ${SHADE[paint]}`} />
      <Path d="M118 74h84" fill="none" strokeWidth="3" strokeLinecap="round" className="stroke-foreground" opacity="0.35" />
      <Path d="M204 150v30" fill="none" strokeWidth="2.5" strokeLinecap="round" className="stroke-foreground" />
      <Circle cx="204" cy="184" r="4.5" className="fill-foreground" />
    </Svg>
  )
}

export function ProductDetail({
  brand = "Halden Studio",
  name = "Arc table lamp",
  price = 148,
  currency = "$",
  rating = 4.8,
  reviewCount = 212,
  colours = COLOURS,
  sizes = SIZES,
  description = "A spun steel shade on a weighted base, with a pull cord and a warm dimmable bulb in the box. Wipes clean with a dry cloth.",
  defaultColourId,
  defaultSizeId,
  defaultFavourite = false,
  added = false,
  onAddToBag,
  onFavouriteChange,
  onBack,
  onShare,
}: ProductDetailProps) {
  const [colourId, setColourId] = React.useState(defaultColourId ?? colours[0]?.id ?? "")
  const [sizeId, setSizeId] = React.useState(defaultSizeId ?? sizes.find((s) => !s.soldOut)?.id ?? "")
  const [favourite, setFavourite] = React.useState(defaultFavourite)
  const [quantity, setQuantity] = React.useState(1)

  const colour = colours.find((c) => c.id === colourId) ?? colours[0]
  const paint: Paint = colour?.paint ?? "primary"
  const sum = `${currency}${(price * quantity).toLocaleString("en-US")}`

  const flip = () => {
    setFavourite(!favourite)
    onFavouriteChange?.(!favourite)
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="mx-3 mt-1 h-[284px] overflow-hidden rounded-3xl bg-muted">
          <View className="absolute inset-0 items-center justify-center">
            <Lamp paint={paint} label={`${name} in ${colour?.name ?? "the picked colour"}`} />
          </View>
          <View className="flex-row items-center gap-2 px-3 pt-3">
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
              <Icon name="chevron-left" className="size-5 text-foreground" />
            </Pressable>
            <View className="flex-1" />
            <Pressable accessibilityRole="button" accessibilityLabel="Share" onPress={onShare} className="size-11 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
              <Icon name="share" className="size-5 text-foreground" />
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel={favourite ? "Remove from favourites" : "Add to favourites"} onPress={flip} className="size-11 items-center justify-center rounded-full border border-border bg-card active:opacity-70">
              <Icon name="heart" filled={favourite} className={favourite ? "size-5 text-primary" : "size-5 text-foreground"} />
            </Pressable>
          </View>
        </View>

        <View className="px-6 pt-5">
          <Text className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{brand}</Text>
          <View className="mt-1 flex-row items-start gap-4">
            <Text accessibilityRole="header" className="flex-1 text-[28px] font-bold leading-8 text-foreground">{name}</Text>
            <Text className="text-2xl font-bold leading-8 text-foreground">{currency}{price.toLocaleString("en-US")}</Text>
          </View>
          <View className="mt-2 flex-row items-center gap-1.5">
            <Icon name="star" filled className="size-4 text-primary" />
            <Text className="text-sm font-semibold text-foreground">{rating.toFixed(1)}</Text>
            <Text className="text-sm text-muted-foreground">{reviewCount} reviews</Text>
          </View>

          <View className="mt-5 flex-row items-center justify-between">
            <View>
              <Text className="text-sm font-semibold text-foreground">Colour</Text>
              <Text accessibilityLiveRegion="polite" className="mt-0.5 text-sm text-muted-foreground">{colour?.name}</Text>
            </View>
            <View accessibilityRole="radiogroup" accessibilityLabel="Colour" className="flex-row gap-1">
              {colours.map((c) => {
                const on = c.id === colourId
                return (
                  <Pressable key={c.id} accessibilityRole="radio" accessibilityLabel={c.name} accessibilityState={{ checked: on }} onPress={() => setColourId(c.id)} className={`size-11 items-center justify-center rounded-full border-2 active:opacity-70 ${on ? "border-foreground" : "border-background"}`}>
                    <View className={`size-8 rounded-full border border-border ${SWATCH[c.paint]}`} />
                  </Pressable>
                )
              })}
            </View>
          </View>

          <Text className="mt-5 text-sm font-semibold text-foreground">Size</Text>
          <View accessibilityRole="radiogroup" accessibilityLabel="Size" className="mt-2 flex-row gap-2">
            {sizes.map((s) => {
              const on = s.id === sizeId
              return (
                <Pressable key={s.id} accessibilityRole="radio" accessibilityLabel={`${s.label}${s.note ? `, ${s.note}` : ""}${s.soldOut ? ", sold out" : ""}`} accessibilityState={{ checked: on, disabled: Boolean(s.soldOut) }} disabled={s.soldOut} onPress={() => setSizeId(s.id)} className={`h-14 flex-1 items-center justify-center rounded-2xl border active:opacity-70 disabled:opacity-60 ${on ? "border-primary bg-primary" : "border-border bg-card"}`}>
                  <Text className={`text-sm font-semibold ${on ? "text-primary-foreground" : "text-foreground"}`}>{s.label}</Text>
                  {s.note ? <Text className={`text-xs ${on ? "text-primary-foreground" : "text-muted-foreground"}`}>{s.soldOut ? "Sold out" : s.note}</Text> : null}
                </Pressable>
              )
            })}
          </View>

          <Text className="mt-5 text-[15px] leading-6 text-muted-foreground">{description}</Text>
        </View>
      </ScrollView>

      <View className="flex-row items-center gap-3 border-t border-border bg-background px-5 pb-5 pt-3">
        <View className="h-14 flex-row items-center rounded-2xl bg-muted px-1">
          <Pressable accessibilityRole="button" accessibilityLabel="One fewer" accessibilityState={{ disabled: quantity <= 1 }} disabled={quantity <= 1} onPress={() => setQuantity(quantity - 1)} className="size-11 items-center justify-center rounded-full active:opacity-70 disabled:opacity-60">
            <Icon name="minus" className="size-5 text-foreground" />
          </Pressable>
          <Text accessibilityLabel={`Quantity ${quantity}`} accessibilityLiveRegion="polite" className="w-7 text-center text-base font-semibold text-foreground">{quantity}</Text>
          <Pressable accessibilityRole="button" accessibilityLabel="One more" accessibilityState={{ disabled: quantity >= 9 }} disabled={quantity >= 9} onPress={() => setQuantity(quantity + 1)} className="size-11 items-center justify-center rounded-full active:opacity-70 disabled:opacity-60">
            <Icon name="plus" className="size-5 text-foreground" />
          </Pressable>
        </View>
        <Pressable accessibilityRole="button" onPress={() => onAddToBag?.({ colourId, sizeId, quantity })} className="h-14 flex-1 flex-row items-center justify-center gap-2 rounded-2xl bg-primary px-4 active:opacity-80">
          <Icon name={added ? "check" : "bag"} className="size-5 text-primary-foreground" />
          <Text accessibilityLiveRegion="polite" className="text-base font-semibold text-primary-foreground">{added ? "Added to bag" : `Add to bag · ${sum}`}</Text>
        </Pressable>
      </View>
    </View>
  )
}
