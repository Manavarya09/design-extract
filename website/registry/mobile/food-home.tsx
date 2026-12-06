// designlang mobile: Food home.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons and the food drawn where there is no photograph.

import * as React from "react"
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg, type IconName } from "./lib/icons"

/** The drawings the screen can make in place of a photo. */
export type FoodArtKind = "pizza" | "bowl" | "burger" | "sushi"

export type FoodCategory = { id: string; label: string }

export type FoodOffer = {
  id: string
  /** A short line above the title, such as "This week". */
  kicker: string
  title: string
  /** What pressing the card does, as words: "Order now". */
  action: string
  /** The address of a photograph for the card. With none, the drawing is shown. */
  image?: string
  /** The drawing shown when there is no photograph. A bowl when left out. */
  art?: FoodArtKind
  /** Which pair of theme colours the card wears. */
  look?: "primary" | "secondary" | "accent"
}

export type FoodRestaurant = {
  id: string
  name: string
  /** A short line such as "Wood-fired pizza · $$". */
  detail: string
  /** Already formatted: "4.8". */
  rating: string
  /** Already formatted: "20-30 min". */
  time: string
  /** Already formatted: "$1.99 delivery" or "Free delivery". */
  fee: string
  /** The address of a photograph of the place or its food. With none, the drawing is shown. */
  image?: string
  /** The drawing shown when there is no photograph. A bowl when left out. */
  art?: FoodArtKind
  saved?: boolean
}

export type FoodTab = { id: string; label: string; icon: IconName }

export type FoodHomeProps = {
  addressLabel?: string
  address?: string
  /** How many things are in the bag. Zero hides the count. */
  bagCount?: number
  searchPlaceholder?: string
  /** What is typed in the search field. */
  query?: string
  onQueryChange?: (query: string) => void
  onSearch?: (query: string) => void
  categories?: FoodCategory[]
  /** The id of the picked category. */
  category?: string
  onCategoryChange?: (id: string) => void
  offers?: FoodOffer[]
  onOfferPress?: (id: string) => void
  listTitle?: string
  /** The places to list. The screen shows them as given; filter them before passing. */
  restaurants?: FoodRestaurant[]
  onRestaurantPress?: (id: string) => void
  /** Called with the place's id and whether it is now saved. */
  onSaveChange?: (id: string, saved: boolean) => void
  /** Shown in place of the list when it is empty. */
  emptyText?: string
  tabs?: FoodTab[]
  /** The id of the tab that is open. */
  tab?: string
  onTabChange?: (id: string) => void
  onAddress?: () => void
  onBag?: () => void
}

const CATEGORIES: FoodCategory[] = [
  { id: "all", label: "All" },
  { id: "pizza", label: "Pizza" },
  { id: "bowls", label: "Bowls" },
  { id: "burgers", label: "Burgers" },
  { id: "sushi", label: "Sushi" },
]

const OFFERS: FoodOffer[] = [
  { id: "first", kicker: "New here", title: "Free delivery on your first three orders", action: "Order now", art: "pizza", look: "primary" },
  { id: "lunch", kicker: "Weekdays, 12 to 2", title: "Lunch bowls from $8", action: "See bowls", art: "bowl", look: "secondary" },
  { id: "pair", kicker: "This weekend", title: "Two burgers for $15", action: "See burgers", art: "burger", look: "accent" },
]

const RESTAURANTS: FoodRestaurant[] = [
  { id: "ember", name: "Ember and Rye", detail: "Wood-fired pizza · $$", rating: "4.8", time: "20-30 min", fee: "$1.99 delivery", art: "pizza", saved: true },
  { id: "tallgrass", name: "Tallgrass Bowls", detail: "Grain bowls, salads · $", rating: "4.6", time: "15-25 min", fee: "Free delivery", art: "bowl" },
  { id: "copper", name: "Copper Griddle", detail: "Burgers, shakes · $$", rating: "4.7", time: "25-35 min", fee: "$2.49 delivery", art: "burger" },
  { id: "kumo", name: "Kumo Counter", detail: "Sushi, rice bowls · $$$", rating: "4.9", time: "30-40 min", fee: "$3.49 delivery", art: "sushi" },
]

const TABS: FoodTab[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "search", label: "Search", icon: "search" },
  { id: "orders", label: "Orders", icon: "bag" },
  { id: "account", label: "Account", icon: "user" },
]

// The colour pairs a drawing can wear: its ink, and the colour it sits on.
const LOOKS = {
  primary: { card: "bg-primary", text: "text-primary-foreground", ink: "fill-primary-foreground", cut: "fill-primary", line: "stroke-primary-foreground", cutLine: "stroke-primary" },
  secondary: { card: "border border-border bg-secondary", text: "text-secondary-foreground", ink: "fill-secondary-foreground", cut: "fill-secondary", line: "stroke-secondary-foreground", cutLine: "stroke-secondary" },
  accent: { card: "border border-border bg-accent", text: "text-accent-foreground", ink: "fill-accent-foreground", cut: "fill-accent", line: "stroke-accent-foreground", cutLine: "stroke-accent" },
  muted: { card: "bg-muted", text: "text-foreground", ink: "fill-muted-foreground", cut: "fill-muted", line: "stroke-muted-foreground", cutLine: "stroke-muted" },
}

type Look = (typeof LOOKS)[keyof typeof LOOKS]

// Food drawn in two colours on a 96 by 96 grid. Decoration: screen readers skip it.
function FoodArt({ kind, look, className }: { kind: FoodArtKind; look: Look; className: string }) {
  return (
    <Svg viewBox="0 0 96 96" fill="none" className={className} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      {kind === "pizza" ? (
        <>
          <Circle cx={48} cy={48} r={42} className={look.ink} />
          <Circle cx={48} cy={48} r={35} className={look.cut} />
          <Circle cx={48} cy={48} r={31} className={look.ink} />
          <Path d="M48 48V8M48 48l34.6 20M48 48L13.4 68" strokeWidth={2.5} strokeLinecap="round" className={look.cutLine} />
          <Circle cx={36} cy={32} r={5.5} className={look.cut} />
          <Circle cx={62} cy={36} r={5.5} className={look.cut} />
          <Circle cx={70} cy={54} r={4} className={look.cut} />
          <Circle cx={48} cy={66} r={5.5} className={look.cut} />
          <Circle cx={30} cy={52} r={4.5} className={look.cut} />
        </>
      ) : null}
      {kind === "bowl" ? (
        <>
          <Path d="M60 34L84 8M68 36l22-20" strokeWidth={3.5} strokeLinecap="round" className={look.line} />
          <Circle cx={30} cy={42} r={11} className={look.ink} />
          <Circle cx={49} cy={38} r={13} className={look.ink} />
          <Circle cx={67} cy={43} r={10} className={look.ink} />
          <Path d="M8 50h80a40 40 0 0 1-80 0z" className={look.ink} />
          <Path d="M8 50h80" strokeWidth={3} className={look.cutLine} />
          <Path d="M24 64h48" strokeWidth={3} strokeLinecap="round" className={look.cutLine} />
          <Rect x={36} y={86} width={24} height={6} rx={3} className={look.ink} />
        </>
      ) : null}
      {kind === "burger" ? (
        <>
          <Path d="M12 44a36 30 0 0 1 72 0z" className={look.ink} />
          <Circle cx={34} cy={30} r={2.2} className={look.cut} />
          <Circle cx={48} cy={24} r={2.2} className={look.cut} />
          <Circle cx={62} cy={30} r={2.2} className={look.cut} />
          <Circle cx={42} cy={36} r={2.2} className={look.cut} />
          <Circle cx={56} cy={36} r={2.2} className={look.cut} />
          <Path d="M10 52q6 7 12 0t12 0 12 0 12 0 12 0 12 0" strokeWidth={4} strokeLinecap="round" className={look.line} />
          <Rect x={12} y={61} width={72} height={10} rx={5} className={look.ink} />
          <Path d="M12 76h72v3a9 9 0 0 1-9 9H21a9 9 0 0 1-9-9z" className={look.ink} />
        </>
      ) : null}
      {kind === "sushi" ? (
        <>
          <Circle cx={30} cy={60} r={23} className={look.ink} />
          <Circle cx={30} cy={60} r={15} className={look.cut} />
          <Circle cx={30} cy={60} r={7} className={look.ink} />
          <Circle cx={68} cy={34} r={21} className={look.ink} />
          <Circle cx={68} cy={34} r={13.5} className={look.cut} />
          <Circle cx={68} cy={34} r={6} className={look.ink} />
          <Path d="M56 86h30" strokeWidth={4} strokeLinecap="round" className={look.line} />
        </>
      ) : null}
    </Svg>
  )
}

export function FoodHome({
  addressLabel = "Deliver to",
  address = "48 Alder Street",
  bagCount = 0,
  searchPlaceholder = "Dishes, places, cuisines",
  query = "",
  onQueryChange,
  onSearch,
  categories = CATEGORIES,
  category = "all",
  onCategoryChange,
  offers = OFFERS,
  onOfferPress,
  listTitle = "Near you",
  restaurants = RESTAURANTS,
  onRestaurantPress,
  onSaveChange,
  emptyText = "Nothing matches. Try another word or category.",
  tabs = TABS,
  tab = "home",
  onTabChange,
  onAddress,
  onBag,
}: FoodHomeProps) {
  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-5 pb-2 pt-2">
        <Pressable accessibilityRole="button" accessibilityLabel={`${addressLabel} ${address}. Change the address`} onPress={onAddress} className="min-h-11 flex-1 flex-row items-center gap-3 active:opacity-70">
          <View className="size-11 items-center justify-center rounded-full bg-secondary">
            <Icon name="pin" className="size-[22px] text-secondary-foreground" />
          </View>
          <View className="flex-1">
            <Text className="text-xs font-medium leading-4 text-muted-foreground">{addressLabel}</Text>
            <View className="flex-row items-center gap-1">
              <Text numberOfLines={1} className="shrink text-[17px] font-semibold leading-6 text-foreground">{address}</Text>
              <Icon name="chevron-down" strokeWidth={2.25} className="size-4 text-foreground" />
            </View>
          </View>
        </Pressable>
        <View>
          <Pressable accessibilityRole="button" accessibilityLabel={bagCount > 0 ? `Your bag, ${bagCount} ${bagCount === 1 ? "thing" : "things"}` : "Your bag, empty"} onPress={onBag} className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-muted">
            <Icon name="bag" className="size-[22px] text-foreground" />
          </Pressable>
          {/* The count sits beside the button, not in it; the button's name already says it. */}
          {bagCount > 0 ? (
            <View accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="absolute -right-1 h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1" style={{ top: -4 }}>
              <Text className="text-[11px] font-bold leading-4 text-primary-foreground">{bagCount}</Text>
            </View>
          ) : null}
        </View>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="pb-6">
        <View className="mx-5 mt-1 h-12 flex-row items-center gap-3 rounded-2xl border border-input bg-card pl-4 pr-1">
          <Icon name="search" className="size-5 text-muted-foreground" />
          <TextInput
            accessibilityLabel="Search food and places"
            value={query}
            onChangeText={onQueryChange}
            onSubmitEditing={() => onSearch?.(query)}
            placeholder={searchPlaceholder}
            autoCapitalize="none"
            returnKeyType="search"
            className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
          />
          {query ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Clear the search" onPress={() => onQueryChange?.("")} className="size-11 items-center justify-center rounded-full active:bg-muted">
              <Icon name="x" className="size-5 text-muted-foreground" />
            </Pressable>
          ) : null}
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} accessibilityRole="tablist" contentContainerClassName="gap-2 px-5 pb-1 pt-3">
          {categories.map((c) => {
            const on = c.id === category
            return (
              <Pressable key={c.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onCategoryChange?.(c.id)} className={on ? "h-11 min-w-11 items-center justify-center rounded-full bg-primary px-5 active:opacity-80" : "h-11 min-w-11 items-center justify-center rounded-full border border-border bg-card px-5 active:bg-muted"}>
                <Text className={on ? "text-sm font-semibold text-primary-foreground" : "text-sm font-medium text-foreground"}>{c.label}</Text>
              </Pressable>
            )
          })}
        </ScrollView>

        {offers.length ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-3 px-5 pt-3">
            {offers.map((offer) => {
              const look = LOOKS[offer.look ?? "primary"]
              return (
                <Pressable key={offer.id} accessibilityRole="button" accessibilityLabel={`${offer.kicker}. ${offer.title}. ${offer.action}`} onPress={() => onOfferPress?.(offer.id)} className={`h-[156px] w-[300px] flex-row overflow-hidden rounded-3xl pl-5 active:opacity-80 ${look.card}`}>
                  <View className="flex-1 justify-between py-5 pr-3">
                    <View>
                      <Text numberOfLines={1} className={`text-xs font-semibold uppercase leading-4 tracking-wider ${look.text}`}>{offer.kicker}</Text>
                      <Text numberOfLines={3} className={`mt-1 text-[19px] font-bold leading-6 ${look.text}`}>{offer.title}</Text>
                    </View>
                    <View className="flex-row items-center gap-1">
                      <Text className={`text-sm font-semibold underline ${look.text}`}>{offer.action}</Text>
                    </View>
                  </View>
                  {offer.image ? (
                    // Decoration: the card's name already says what the offer is.
                    <Image source={{ uri: offer.image }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="m-2 h-[140px] w-[116px] rounded-2xl bg-muted" />
                  ) : (
                    <View className="w-[112px] items-end justify-end">
                      <FoodArt kind={offer.art ?? "bowl"} look={look} className="mb-4 mr-4 size-24" />
                    </View>
                  )}
                </Pressable>
              )
            })}
          </ScrollView>
        ) : null}

        <View className="mt-5 flex-row items-end justify-between px-5">
          <Text accessibilityRole="header" className="text-xl font-bold text-foreground">{listTitle}</Text>
          <Text accessibilityLiveRegion="polite" className="text-[13px] leading-6 text-muted-foreground">{restaurants.length} {restaurants.length === 1 ? "place" : "places"}</Text>
        </View>

        <View className="mt-2 px-5">
          {restaurants.length === 0 ? (
            <View className="items-center rounded-3xl border border-border bg-card px-6 py-8">
              <Icon name="search" className="size-6 text-muted-foreground" />
              <Text className="mt-2 text-center text-[15px] leading-[22px] text-muted-foreground">{emptyText}</Text>
            </View>
          ) : null}
          {restaurants.map((place, index) => (
            <View key={place.id} className={index < restaurants.length - 1 ? "flex-row items-center border-b border-border" : "flex-row items-center"}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`${place.name}. ${place.detail}. Rated ${place.rating}. ${place.time}. ${place.fee}`}
                onPress={() => onRestaurantPress?.(place.id)}
                className="flex-1 flex-row items-center gap-3 py-3 active:opacity-70"
              >
                {place.image ? (
                  // Decoration: the row's name already says which place this is.
                  <Image source={{ uri: place.image }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants" className="size-[76px] rounded-2xl bg-muted" />
                ) : (
                  <View className="size-[76px] items-center justify-center rounded-2xl bg-muted">
                    <FoodArt kind={place.art ?? "bowl"} look={LOOKS.muted} className="size-12" />
                  </View>
                )}
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-base font-semibold leading-[22px] text-foreground">{place.name}</Text>
                  <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">{place.detail}</Text>
                  <View className="mt-1 flex-row items-center gap-1">
                    <Icon name="star" filled className="size-3.5 text-primary" />
                    <Text className="text-[13px] font-semibold leading-[18px] text-foreground">{place.rating}</Text>
                    <Text numberOfLines={1} className="flex-1 text-[13px] leading-[18px] text-muted-foreground"> · {place.time} · {place.fee}</Text>
                  </View>
                </View>
              </Pressable>
              <Pressable accessibilityRole="button" accessibilityLabel={place.saved ? `Remove ${place.name} from saved` : `Save ${place.name}`} accessibilityState={{ selected: Boolean(place.saved) }} onPress={() => onSaveChange?.(place.id, !place.saved)} className="-mr-2 size-11 items-center justify-center rounded-full active:bg-muted">
                <Icon name="heart" filled={Boolean(place.saved)} className={place.saved ? "size-[22px] text-primary" : "size-[22px] text-muted-foreground"} />
              </Pressable>
            </View>
          ))}
        </View>
      </ScrollView>

      <View accessibilityRole="tablist" className="flex-row border-t border-border bg-background px-2 pt-1">
        {tabs.map((item) => {
          const on = item.id === tab
          return (
            <Pressable key={item.id} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onTabChange?.(item.id)} className="min-h-14 flex-1 items-center justify-center gap-1 active:opacity-70">
              <Icon name={item.icon} strokeWidth={on ? 2.25 : 1.75} className={on ? "size-6 text-primary" : "size-6 text-muted-foreground"} />
              <Text className={on ? "text-[11px] font-semibold text-foreground" : "text-[11px] font-medium text-muted-foreground"}>{item.label}</Text>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}
