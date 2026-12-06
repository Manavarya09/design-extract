// designlang mobile: Plans.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon } from "./lib/icons"

export type Plan = {
  id: string
  name: string
  /** The amount charged each time, such as "$39.99". */
  price: string
  /** How often, after the amount: "a year". */
  period: string
  /** A second line, such as what a year works out to each month. */
  note?: string
  /** A short tag on the card, such as the saving against the other plan. */
  badge?: string
  /** The full sentence shown under the button when this plan is picked. */
  priceLine: string
  /** How the plan renews, in plain words, for the small print. */
  renewal: string
}

export type PlansProps = {
  title?: string
  lede?: string
  benefits?: string[]
  /** Two read best: they sit side by side. */
  plans?: Plan[]
  /** The plan picked. Leave out and the screen keeps track itself, starting with the first. */
  planId?: string
  onPlanChange?: (id: string) => void
  buttonLabel?: string
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  /** Called with the picked plan's id. */
  onStart?: (id: string) => void
  onRestore?: () => void
  onClose?: () => void
}

const PLANS: Plan[] = [
  {
    id: "yearly",
    name: "Yearly",
    price: "$39.99",
    period: "a year",
    note: "$3.33 a month",
    badge: "Save 44%",
    priceLine: "Free for 7 days, then $39.99 a year.",
    renewal: "Your plan renews every year at $39.99 until you cancel.",
  },
  {
    id: "monthly",
    name: "Monthly",
    price: "$5.99",
    period: "a month",
    note: "$71.88 a year",
    priceLine: "Free for 7 days, then $5.99 a month.",
    renewal: "Your plan renews every month at $5.99 until you cancel.",
  },
]

export function Plans({
  title = "Read without limits",
  lede = "Try Fernbook Plus free for 7 days.",
  benefits = ["Every book and audiobook", "Downloads for reading offline", "Notes on all your devices"],
  plans = PLANS,
  planId,
  onPlanChange,
  buttonLabel = "Start free trial",
  busy = false,
  onStart,
  onRestore,
  onClose,
}: PlansProps) {
  const [own, setOwn] = React.useState(plans[0]?.id)
  const picked = plans.find((plan) => plan.id === (planId ?? own)) ?? plans[0]

  const pick = (id: string) => {
    setOwn(id)
    onPlanChange?.(id)
  }

  return (
    <View className="flex-1 bg-background">
      <View className="h-12 flex-row items-center px-3">
        <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} className="size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="x" className="size-6 text-foreground" />
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-6 pb-4 pt-1">
        <Text accessibilityRole="header" className="text-[30px] font-bold leading-9 text-foreground">{title}</Text>
        <Text className="mt-2 text-base leading-6 text-muted-foreground">{lede}</Text>

        <View className="mt-6 gap-3.5">
          {benefits.map((benefit) => (
            <View key={benefit} className="flex-row items-center gap-3">
              <View className="size-7 items-center justify-center rounded-full bg-primary">
                <Icon name="check" strokeWidth={2.5} className="size-4 text-primary-foreground" />
              </View>
              <Text className="flex-1 text-base leading-[22px] text-foreground">{benefit}</Text>
            </View>
          ))}
        </View>

        <View accessibilityRole="radiogroup" accessibilityLabel="Plan" className="mt-7 flex-row gap-3">
          {plans.map((plan) => {
            const on = plan.id === picked?.id
            return (
              <Pressable
                key={plan.id}
                accessibilityRole="radio"
                accessibilityState={{ checked: on }}
                accessibilityLabel={[plan.name, `${plan.price} ${plan.period}`, plan.note, plan.badge].filter(Boolean).join(", ")}
                onPress={() => pick(plan.id)}
                className={on ? "min-h-[140px] flex-1 rounded-3xl border-2 border-primary bg-card p-4 active:opacity-80" : "min-h-[140px] flex-1 rounded-3xl border-2 border-border bg-card p-4 active:opacity-80"}
              >
                <View className="flex-row items-center justify-between">
                  <View className={on ? "size-6 items-center justify-center rounded-full bg-primary" : "size-6 rounded-full border-2 border-input"}>
                    {on ? <Icon name="check" strokeWidth={3} className="size-3.5 text-primary-foreground" /> : null}
                  </View>
                  {plan.badge ? (
                    <View className="rounded-full bg-secondary px-2.5 py-1">
                      <Text className="text-xs font-semibold text-secondary-foreground">{plan.badge}</Text>
                    </View>
                  ) : null}
                </View>
                <Text className="mt-4 text-[15px] font-medium text-muted-foreground">{plan.name}</Text>
                <View className="mt-1 flex-row flex-wrap items-baseline gap-x-1.5">
                  <Text className="text-2xl font-bold leading-8 text-foreground">{plan.price}</Text>
                  <Text className="text-sm text-muted-foreground">{plan.period}</Text>
                </View>
                {plan.note ? <Text className="mt-0.5 text-sm text-muted-foreground">{plan.note}</Text> : null}
              </Pressable>
            )
          })}
        </View>
      </ScrollView>

      <View className="border-t border-border px-6 pb-3 pt-4">
        <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy }} disabled={busy} onPress={() => picked && onStart?.(picked.id)} className="h-[54px] items-center justify-center rounded-2xl bg-primary active:opacity-80 disabled:opacity-60">
          <Text className="text-[17px] font-semibold text-primary-foreground">{busy ? "Starting your trial" : buttonLabel}</Text>
        </Pressable>
        {picked ? <Text accessibilityLiveRegion="polite" className="mt-3 text-center text-[15px] font-semibold text-foreground">{picked.priceLine}</Text> : null}
        {picked ? (
          <Text className="mt-2 text-center text-[13px] leading-[18px] text-muted-foreground">
            {picked.renewal} You will not be charged if you cancel before the trial ends. Cancel any time in your account settings.
          </Text>
        ) : null}
        <Pressable accessibilityRole="button" onPress={onRestore} className="min-h-11 items-center justify-center self-center px-3 active:opacity-60">
          <Text className="text-sm font-medium text-foreground underline">Restore purchase</Text>
        </Pressable>
      </View>
    </View>
  )
}
