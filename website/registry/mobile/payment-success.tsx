// designlang mobile: Payment success.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons and drawings in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Path, Svg } from "./lib/icons"

export type PaymentSuccessRow = { label: string; value: string }

export type PaymentSuccessProps = {
  title?: string
  /** The amount as it should read, with its currency: "$84.20". */
  amount?: string
  /** Who the money went to. */
  recipient?: string
  /** The receipt's labelled rows, above the dashed line. */
  rows?: PaymentSuccessRow[]
  /** What the amount is made of. Shown when "Show breakdown" is pressed; leave empty to hide that row. */
  breakdown?: PaymentSuccessRow[]
  /** A short message above the buttons, such as "Receipt copied". */
  notice?: string
  onShare?: () => void
  onDone?: () => void
}

const DEFAULT_ROWS: PaymentSuccessRow[] = [
  { label: "Date", value: "12 June, 2:41 pm" },
  { label: "Paid with", value: "Northbank Debit 4821" },
  { label: "Reference", value: "MF-20418-7731" },
]

const DEFAULT_BREAKDOWN: PaymentSuccessRow[] = [
  { label: "Sourdough class for two", value: "$72.00" },
  { label: "Booking fee", value: "$5.50" },
  { label: "Tax", value: "$6.70" },
]

// The badge: a ring, a filled disc and a check mark, with a few confetti dots.
function Badge() {
  return (
    <Svg viewBox="0 0 160 128" fill="none" className="h-32 w-40" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Circle cx={80} cy={64} r={60} className="fill-muted" />
      <Circle cx={80} cy={64} r={44} className="fill-primary" />
      <Path d="M60 65.500l13.500 13.500L101 51" className="stroke-primary-foreground" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      <Circle cx={14} cy={36} r={5} className="fill-primary" />
      <Circle cx={150} cy={88} r={4} className="fill-primary" />
      <Circle cx={142} cy={22} r={6} className="fill-border" />
      <Circle cx={10} cy={96} r={3.5} className="fill-muted-foreground" opacity={0.6} />
      <Path d="M24 14l5 5M29 14l-5 5" className="stroke-muted-foreground" strokeWidth={2.5} strokeLinecap="round" opacity={0.7} />
      <Path d="M144 112l5 5M149 112l-5 5" className="stroke-primary" strokeWidth={2.5} strokeLinecap="round" />
    </Svg>
  )
}

function Row({ label, value, strong = false }: PaymentSuccessRow & { strong?: boolean }) {
  return (
    <View className="flex-row items-center justify-between gap-4">
      <Text className={strong ? "text-[17px] font-bold text-card-foreground" : "text-[15px] text-muted-foreground"}>{label}</Text>
      <Text numberOfLines={1} className={strong ? "text-[17px] font-bold text-card-foreground" : "flex-1 text-right text-[15px] font-medium text-card-foreground"}>{value}</Text>
    </View>
  )
}

export function PaymentSuccess({
  title = "Payment sent",
  amount = "$84.20",
  recipient = "Marlow and Finch Bakery",
  rows = DEFAULT_ROWS,
  breakdown = DEFAULT_BREAKDOWN,
  notice,
  onShare,
  onDone,
}: PaymentSuccessProps) {
  const [open, setOpen] = React.useState(false)

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="items-center px-6 pb-6 pt-8">
        <View accessibilityRole="image" accessibilityLabel="Check mark">
          <Badge />
        </View>
        <Text accessibilityRole="header" className="mt-5 text-[17px] font-semibold text-foreground">{title}</Text>
        <Text className="mt-1 text-[44px] font-bold leading-[52px] text-foreground">{amount}</Text>
        <Text className="mt-1 text-center text-base leading-6 text-muted-foreground">to {recipient}</Text>

        <View className="mt-8 self-stretch overflow-hidden rounded-3xl border border-border bg-card">
          <View className="gap-4 px-5 pb-4 pt-5">
            {rows.map((row) => <Row key={row.label} {...row} />)}
          </View>

          {/* The tear line: a notch at each edge and a row of short dashes. */}
          <View className="flex-row items-center">
            <View className="-ml-3 size-6 rounded-full border border-border bg-background" />
            <View className="flex-1 flex-row gap-1.5 overflow-hidden px-2">
              {Array.from({ length: 24 }, (_, i) => <View key={i} className="h-0.5 flex-1 rounded-full bg-border" />)}
            </View>
            <View className="-mr-3 size-6 rounded-full border border-border bg-background" />
          </View>

          {open ? (
            <View className="gap-4 px-5 pt-4">
              {breakdown.map((row) => <Row key={row.label} {...row} />)}
            </View>
          ) : null}
          <View className="px-5 pb-2 pt-4">
            <Row label="Total paid" value={amount} strong />
          </View>
          {breakdown.length ? (
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} className="min-h-11 flex-row items-center justify-center gap-1 pb-2 active:opacity-60">
              <Text className="text-sm font-medium text-card-foreground underline">{open ? "Hide breakdown" : "Show breakdown"}</Text>
              <Icon name={open ? "chevron-up" : "chevron-down"} className="size-4 text-card-foreground" />
            </Pressable>
          ) : <View className="h-3" />}
        </View>
      </ScrollView>

      <View className="gap-3 px-6 pb-5 pt-2">
        {notice ? <Text accessibilityLiveRegion="polite" className="text-center text-sm leading-5 text-muted-foreground">{notice}</Text> : null}
        <Pressable accessibilityRole="button" onPress={onShare} className="h-[52px] flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-card active:bg-muted">
          <Icon name="share" className="size-5 text-card-foreground" />
          <Text className="text-base font-semibold text-card-foreground">Share receipt</Text>
        </Pressable>
        <Pressable accessibilityRole="button" onPress={onDone} className="h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80">
          <Text className="text-base font-semibold text-primary-foreground">Done</Text>
        </Pressable>
      </View>
    </View>
  )
}
