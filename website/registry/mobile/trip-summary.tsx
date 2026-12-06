// designlang mobile: Trip summary.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons and the drawing parts in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Circle, Icon, Path, Rect, Svg } from "./lib/icons"

export type TripSummaryFare = { label: string; amount: number }

export type TripSummaryProps = {
  title?: string
  /** When the ride happened, as it should read. */
  date?: string
  pickup?: { place: string; time: string }
  dropoff?: { place: string; time: string }
  distance?: string
  duration?: string
  /** The lines that add up to the fare. A discount is a negative amount. */
  fare?: TripSummaryFare[]
  /** Written before every amount. */
  currency?: string
  /** Where the fare was charged. */
  paidWith?: string
  driver?: { name: string; initials: string; car: string; plate: string }
  /** The stars filled to begin with, 0 to 5. */
  initialRating?: number
  /** The three tips offered as chips. */
  tips?: number[]
  onBack?: () => void
  onHelp?: () => void
  onRate?: (stars: number) => void
  /** Called with the rating and the tip when the bottom button is pressed. */
  onDone?: (result: { rating: number; tip: number }) => void
}

const FARE: TripSummaryFare[] = [
  { label: "Base fare", amount: 3.5 },
  { label: "Distance, 7.4 km", amount: 11.1 },
  { label: "Time, 18 min", amount: 4.5 },
  { label: "Booking fee", amount: 1.25 },
  { label: "Evening discount", amount: -2 },
]

const WORDS = ["Tap a star to rate", "Poor", "Fair", "Good", "Very good", "Excellent"]

const money = (amount: number, currency: string) => (amount < 0 ? "-" : "") + currency + Math.abs(amount).toFixed(2)

export function TripSummary({
  title = "Your trip",
  date = "Saturday 5 December, 6:42 pm",
  pickup = { place: "14 Alder Street", time: "6:42 pm" },
  dropoff = { place: "Quay Road Station", time: "7:00 pm" },
  distance = "7.4 km",
  duration = "18 min",
  fare = FARE,
  currency = "$",
  paidWith = "Card ending 4821",
  driver = { name: "Dario Vance", initials: "DV", car: "Grey Solen E4", plate: "KLB 2041" },
  initialRating = 0,
  tips = [1, 2, 4],
  onBack,
  onHelp,
  onRate,
  onDone,
}: TripSummaryProps) {
  const [rating, setRating] = React.useState(initialRating)
  // The chosen chip: an index into tips, "other", or nothing.
  const [choice, setChoice] = React.useState<number | "other" | null>(null)
  const [custom, setCustom] = React.useState("")

  const typed = Number.parseFloat(custom.replace(",", "."))
  const tip = choice === "other" ? (Number.isFinite(typed) && typed > 0 ? typed : 0) : choice === null ? 0 : tips[choice]
  const sum = fare.reduce((all, line) => all + line.amount, 0)
  const firstName = driver.name.split(" ")[0]

  return (
    <View className="flex-1 bg-background">
      <View className="h-14 flex-row items-center justify-between px-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <Text className="text-base font-semibold text-foreground">Receipt</Text>
        <Pressable accessibilityRole="button" accessibilityLabel="Get help with this trip" onPress={onHelp} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="help" className="size-6 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6">
        <Text accessibilityRole="header" className="text-[30px] font-bold leading-10 text-foreground">{title}</Text>
        <Text className="mt-1 text-[15px] text-muted-foreground">{date}</Text>

        <View className="mt-5 overflow-hidden rounded-3xl border border-border bg-card">
          {/* The map: pale streets, the route, a ring where it began and a dot where it ended. */}
          <View accessibilityRole="image" accessibilityLabel={`Route from ${pickup.place} to ${dropoff.place}`} className="h-40 bg-muted">
            <Svg viewBox="0 0 332 160" preserveAspectRatio="xMidYMid slice" fill="none" className="h-40 w-full">
              <Rect x={86} y={56} width={88} height={40} rx={10} className="fill-border" />
              <Path d="M-10 40H342M-10 112H342M70 -10V170M190 -10V170M270 -10V170M-10 176L150 -16" className="stroke-background" strokeWidth={12} />
              <Path d="M46 112H178Q190 112 190 100V52Q190 40 202 40H286" className="stroke-primary" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />
              <Circle cx={46} cy={112} r={8} className="fill-card stroke-primary" strokeWidth={4} />
              <Circle cx={286} cy={40} r={11} className="fill-primary" />
              <Circle cx={286} cy={40} r={4} className="fill-primary-foreground" />
            </Svg>
          </View>

          <View className="px-4 py-4">
            <View className="flex-row items-center gap-3">
              <View className="w-4 items-center">
                <View className="size-3 rounded-full border-[3px] border-primary bg-card" />
              </View>
              <Text numberOfLines={1} className="flex-1 text-base font-medium text-foreground">{pickup.place}</Text>
              <Text className="text-sm text-muted-foreground">{pickup.time}</Text>
            </View>
            <View className="w-4 items-center">
              <View className="h-4 w-0.5 bg-border" />
            </View>
            <View className="flex-row items-center gap-3">
              <View className="w-4 items-center">
                <View className="size-3 rounded-full bg-primary" />
              </View>
              <Text numberOfLines={1} className="flex-1 text-base font-medium text-foreground">{dropoff.place}</Text>
              <Text className="text-sm text-muted-foreground">{dropoff.time}</Text>
            </View>
          </View>
        </View>

        <View className="mt-3 flex-row gap-3">
          <View className="flex-1 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <Icon name="pin" className="size-5 text-muted-foreground" />
            <View>
              <Text className="text-[13px] text-muted-foreground">Distance</Text>
              <Text className="text-lg font-bold text-foreground">{distance}</Text>
            </View>
          </View>
          <View className="flex-1 flex-row items-center gap-3 rounded-2xl border border-border bg-card p-4">
            <Icon name="clock" className="size-5 text-muted-foreground" />
            <View>
              <Text className="text-[13px] text-muted-foreground">Duration</Text>
              <Text className="text-lg font-bold text-foreground">{duration}</Text>
            </View>
          </View>
        </View>

        <Text accessibilityRole="header" className="mt-7 text-lg font-semibold text-foreground">Fare</Text>
        <View className="mt-3 gap-3">
          {fare.map((line) => (
            <View key={line.label} className="flex-row items-center justify-between">
              <Text className="text-[15px] text-muted-foreground">{line.label}</Text>
              <Text className="text-[15px] font-medium text-foreground">{money(line.amount, currency)}</Text>
            </View>
          ))}
          {tip > 0 ? (
            <View className="flex-row items-center justify-between">
              <Text className="text-[15px] text-muted-foreground">Tip for {firstName}</Text>
              <Text className="text-[15px] font-medium text-foreground">{money(tip, currency)}</Text>
            </View>
          ) : null}
        </View>
        <View className="mt-4 flex-row items-center justify-between border-t border-border pt-4">
          <View>
            <Text className="text-base font-semibold text-foreground">Total</Text>
            <View className="mt-0.5 flex-row items-center gap-1.5">
              <Icon name="card" className="size-4 text-muted-foreground" />
              <Text className="text-[13px] text-muted-foreground">{paidWith}</Text>
            </View>
          </View>
          <Text accessibilityLiveRegion="polite" className="text-2xl font-bold text-foreground">{money(sum + tip, currency)}</Text>
        </View>

        <View className="mt-7 rounded-3xl border border-border bg-card p-4">
          <View className="flex-row items-center gap-3">
            <View className="size-12 items-center justify-center rounded-full bg-secondary">
              <Text className="text-base font-semibold text-secondary-foreground">{driver.initials}</Text>
            </View>
            <View className="flex-1">
              <Text numberOfLines={1} className="text-base font-semibold text-foreground">{driver.name}</Text>
              <Text numberOfLines={1} className="text-[13px] text-muted-foreground">{driver.car} · {driver.plate}</Text>
            </View>
          </View>
          <View accessibilityRole="radiogroup" accessibilityLabel={`Rate your ride with ${firstName}`} className="mt-3 flex-row justify-between border-t border-border pt-3">
            {[1, 2, 3, 4, 5].map((star) => (
              <Pressable key={star} accessibilityRole="radio" accessibilityLabel={star === 1 ? "1 star" : `${star} stars`} accessibilityState={{ checked: rating === star }} onPress={() => { setRating(star); onRate?.(star) }} className="size-12 items-center justify-center rounded-full active:bg-muted">
                <Icon name="star" filled={star <= rating} className={star <= rating ? "size-8 text-primary" : "size-8 text-muted-foreground"} strokeWidth={1.5} />
              </Pressable>
            ))}
          </View>
          <Text accessibilityLiveRegion="polite" className="mt-1 text-center text-sm text-muted-foreground">{WORDS[rating] ?? WORDS[0]}</Text>
        </View>

        <Text accessibilityRole="header" className="mt-7 text-lg font-semibold text-foreground">Add a tip for {firstName}</Text>
        <Text className="mt-1 text-sm text-muted-foreground">All of it goes to your driver.</Text>
        <View accessibilityRole="radiogroup" accessibilityLabel="Tip amount" className="mt-3 flex-row gap-2">
          {tips.map((amount, index) => {
            const on = choice === index
            return (
              <Pressable key={amount} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => setChoice(on ? null : index)} className={on ? "h-12 flex-1 items-center justify-center rounded-full border border-primary bg-primary active:opacity-80" : "h-12 flex-1 items-center justify-center rounded-full border border-border bg-card active:bg-muted"}>
                <Text className={on ? "text-base font-semibold text-primary-foreground" : "text-base font-semibold text-foreground"}>{currency}{amount}</Text>
              </Pressable>
            )
          })}
          <Pressable accessibilityRole="radio" accessibilityState={{ checked: choice === "other" }} onPress={() => setChoice(choice === "other" ? null : "other")} className={choice === "other" ? "h-12 flex-1 items-center justify-center rounded-full border border-primary bg-primary active:opacity-80" : "h-12 flex-1 items-center justify-center rounded-full border border-border bg-card active:bg-muted"}>
            <Text className={choice === "other" ? "text-base font-semibold text-primary-foreground" : "text-base font-semibold text-foreground"}>Other</Text>
          </Pressable>
        </View>
        {choice === "other" ? (
          <View className="mt-3 h-[52px] flex-row items-center gap-2 rounded-2xl border border-input bg-card px-4">
            <Text className="text-base font-semibold text-muted-foreground">{currency}</Text>
            <TextInput accessibilityLabel="Tip amount" value={custom} onChangeText={setCustom} placeholder="0.00" keyboardType="decimal-pad" returnKeyType="done" className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground" />
          </View>
        ) : null}
      </ScrollView>

      <View className="border-t border-border bg-background px-5 pb-4 pt-3">
        <Pressable accessibilityRole="button" onPress={() => onDone?.({ rating, tip })} className="h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80">
          <Text className="text-base font-semibold text-primary-foreground">{tip > 0 ? `Add ${money(tip, currency)} tip and finish` : "Done"}</Text>
        </Pressable>
      </View>
    </View>
  )
}
