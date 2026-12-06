// designlang mobile: Money home.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Circle, Icon, Svg, type IconName } from "./lib/icons"

export type MoneyHomeAction = { id: string; label: string; icon: IconName }

export type MoneyHomeActivity = {
  id: string
  title: string
  /** A second line, such as "Groceries" or "Today, 9:12". */
  detail: string
  /** Already formatted, with its sign: "-$42.10" or "+$1,250.00". */
  amount: string
  /** Money coming in is marked with an arrow and read out as received. */
  incoming?: boolean
  icon?: IconName
}

export type MoneyHomeTab = { id: string; label: string; icon: IconName }

export type MoneyHomeProps = {
  greeting?: string
  name?: string
  /** One or two letters shown in the avatar. Worked out from the name when left out. */
  initials?: string
  accountLabel?: string
  /** Already formatted: "$8,420.55". */
  balance?: string
  /** A line under the balance, such as the account's last digits. */
  accountNote?: string
  /** A short line about the month, shown at the foot of the balance card. */
  trend?: string
  /** Start with the balance hidden. The eye button switches it. */
  startHidden?: boolean
  /** Show a dot on the bell. */
  unread?: boolean
  actions?: MoneyHomeAction[]
  activityTitle?: string
  activity?: MoneyHomeActivity[]
  tabs?: MoneyHomeTab[]
  /** The id of the tab that is open. */
  tab?: string
  onTabChange?: (id: string) => void
  onAction?: (id: string) => void
  onActivityPress?: (id: string) => void
  onSeeAll?: () => void
  onBell?: () => void
  onProfile?: () => void
}

const ACTIONS: MoneyHomeAction[] = [
  { id: "send", label: "Send", icon: "send" },
  { id: "request", label: "Request", icon: "arrow-down-left" },
  { id: "top-up", label: "Top up", icon: "plus" },
  { id: "scan", label: "Scan", icon: "scan" },
]

const ACTIVITY: MoneyHomeActivity[] = [
  { id: "1", title: "Fernhill Market", detail: "Groceries · Today, 9:12", amount: "-$42.10", icon: "bag" },
  { id: "2", title: "Dara Whitlock", detail: "Rent share · Yesterday", amount: "+$640.00", incoming: true, icon: "user" },
  { id: "3", title: "Northline Rail", detail: "Travel · Yesterday", amount: "-$18.50", icon: "truck" },
  { id: "4", title: "Lumen Power", detail: "Bills · 3 December", amount: "-$86.24", icon: "bolt" },
  { id: "5", title: "Quill and Co", detail: "Salary · 1 December", amount: "+$3,150.00", incoming: true, icon: "wallet" },
]

const TABS: MoneyHomeTab[] = [
  { id: "home", label: "Home", icon: "home" },
  { id: "cards", label: "Cards", icon: "card" },
  { id: "insights", label: "Insights", icon: "chart" },
  { id: "profile", label: "Profile", icon: "user" },
]

const lettersOf = (name: string) => name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase()

export function MoneyHome({
  greeting = "Good morning",
  name = "Maya Okafor",
  initials,
  accountLabel = "Main account",
  balance = "$8,420.55",
  accountNote = "Mosswood Bank · ending 4471",
  trend = "Up $312.40 this month",
  startHidden = false,
  unread = true,
  actions = ACTIONS,
  activityTitle = "Recent activity",
  activity = ACTIVITY,
  tabs = TABS,
  tab = "home",
  onTabChange,
  onAction,
  onActivityPress,
  onSeeAll,
  onBell,
  onProfile,
}: MoneyHomeProps) {
  const [hidden, setHidden] = React.useState(startHidden)

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center gap-3 px-5 pb-3 pt-2">
        <Pressable accessibilityRole="button" accessibilityLabel={`Your profile, ${name}`} onPress={onProfile} className="size-11 items-center justify-center rounded-full bg-secondary active:opacity-70">
          <Text className="text-[15px] font-semibold text-secondary-foreground">{initials ?? lettersOf(name)}</Text>
        </Pressable>
        <View className="flex-1">
          <Text className="text-[13px] leading-[18px] text-muted-foreground">{greeting}</Text>
          <Text numberOfLines={1} className="text-[17px] font-semibold leading-6 text-foreground">{name}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={unread ? "Notifications, new" : "Notifications"} onPress={onBell} className="size-11 items-center justify-center rounded-full border border-border bg-card active:bg-muted">
          <Icon name="bell" className="size-[22px] text-foreground" />
          {unread ? <View className="absolute right-[11px] size-[9px] rounded-full border-2 border-card bg-primary" style={{ top: 10 }} /> : null}
        </Pressable>
      </View>

      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-6 pt-1">
        <View className="overflow-hidden rounded-3xl bg-primary p-5">
          {/* Two rings in the corner, so the card is not a flat block. */}
          <Svg viewBox="0 0 200 180" fill="none" className="absolute bottom-0 right-0 h-[180px] w-[200px] opacity-10" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <Circle cx={170} cy={160} r={70} strokeWidth={18} className="stroke-primary-foreground" />
            <Circle cx={170} cy={160} r={126} strokeWidth={18} className="stroke-primary-foreground" />
          </Svg>

          <View className="flex-row items-center justify-between">
            <Text className="text-sm font-medium text-primary-foreground">{accountLabel}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={hidden ? "Show the balance" : "Hide the balance"} onPress={() => setHidden(!hidden)} className="-mr-2 -mt-2 size-11 items-center justify-center rounded-full active:opacity-70">
              <Icon name={hidden ? "eye-off" : "eye"} className="size-[22px] text-primary-foreground" />
            </Pressable>
          </View>
          <Text accessibilityLabel={hidden ? "Balance hidden" : `Balance ${balance}`} accessibilityLiveRegion="polite" numberOfLines={1} className="mt-1 text-[38px] font-bold leading-[46px] text-primary-foreground">
            {hidden ? "••••••" : balance}
          </Text>
          <Text className="mt-1 text-[13px] leading-[18px] text-primary-foreground">{accountNote}</Text>
          <View className="mt-5 flex-row items-center gap-2">
            <View className="size-6 items-center justify-center rounded-full bg-primary-foreground">
              <Icon name="arrow-up-right" strokeWidth={2.25} className="size-3.5 text-primary" />
            </View>
            <Text className="text-[13px] font-medium leading-[18px] text-primary-foreground">{trend}</Text>
          </View>
        </View>

        <View className="mt-6 flex-row">
          {actions.map((action) => (
            <Pressable key={action.id} accessibilityRole="button" onPress={() => onAction?.(action.id)} className="min-h-11 flex-1 items-center gap-2 active:opacity-70">
              <View className="size-14 items-center justify-center rounded-full bg-secondary">
                <Icon name={action.icon} className="size-6 text-secondary-foreground" />
              </View>
              <Text numberOfLines={1} className="text-[13px] font-medium text-foreground">{action.label}</Text>
            </Pressable>
          ))}
        </View>

        <View className="mt-6 flex-row items-center justify-between">
          <Text accessibilityRole="header" className="text-xl font-bold text-foreground">{activityTitle}</Text>
          <Pressable accessibilityRole="link" onPress={onSeeAll} className="min-h-11 min-w-11 items-end justify-center active:opacity-60">
            <Text className="text-sm font-medium text-foreground underline">See all</Text>
          </Pressable>
        </View>

        <View className="mt-1 overflow-hidden rounded-3xl border border-border bg-card">
          {activity.map((item, index) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityLabel={`${item.title}, ${item.detail}, ${item.incoming ? "received" : "paid"} ${item.amount.replace(/^[-+]/, "")}`}
              onPress={() => onActivityPress?.(item.id)}
              className="flex-row items-center gap-3 px-4 active:bg-muted"
            >
              <View className="size-11 items-center justify-center rounded-full bg-muted">
                <Icon name={item.icon ?? (item.incoming ? "arrow-down-left" : "card")} className="size-5 text-foreground" />
              </View>
              <View className={index < activity.length - 1 ? "min-h-[68px] flex-1 flex-row items-center gap-3 border-b border-border" : "min-h-[68px] flex-1 flex-row items-center gap-3"}>
                <View className="flex-1">
                  <Text numberOfLines={1} className="text-[15px] font-semibold leading-5 text-foreground">{item.title}</Text>
                  <Text numberOfLines={1} className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{item.detail}</Text>
                </View>
                <View className="flex-row items-center gap-1">
                  {item.incoming ? <Icon name="arrow-down-left" strokeWidth={2.25} className="size-3.5 text-primary" /> : null}
                  <Text className="text-[15px] font-semibold text-foreground">{item.amount}</Text>
                </View>
              </View>
            </Pressable>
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
