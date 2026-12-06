// designlang mobile: Settings.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, View } from "react-native"

import { Icon, type IconName } from "./lib/icons"

export type SettingsRow =
  | {
      kind: "link"
      id: string
      icon: IconName
      label: string
      /** The current choice, shown before the chevron. */
      value?: string
    }
  | {
      kind: "switch"
      id: string
      icon: IconName
      label: string
      /** A second line under the label, saying what the switch does. */
      hint?: string
      on: boolean
    }

export type SettingsGroup = { title: string; rows: SettingsRow[] }

export type SettingsProps = {
  title?: string
  /** The person signed in, shown in the first row. */
  account?: { name: string; email: string }
  groups?: SettingsGroup[]
  /** Shown small under the last row, such as the version. */
  footnote?: string
  onAccount?: () => void
  /** Called with a link row's id when it is pressed. */
  onOpen?: (id: string) => void
  /** Called with a switch row's id and the value it should take. */
  onToggle?: (id: string, on: boolean) => void
  onSignOut?: () => void
}

const GROUPS: SettingsGroup[] = [
  {
    title: "Notifications",
    rows: [
      { kind: "switch", id: "push", icon: "bell", label: "Push notifications", on: true },
      { kind: "switch", id: "digest", icon: "mail", label: "Weekly email", hint: "A summary every Monday", on: false },
    ],
  },
  {
    title: "Appearance",
    rows: [
      { kind: "link", id: "theme", icon: "moon", label: "Theme", value: "System" },
      { kind: "link", id: "language", icon: "globe", label: "Language", value: "English" },
    ],
  },
  {
    title: "Privacy",
    rows: [
      { kind: "switch", id: "private", icon: "lock", label: "Private account", hint: "Only followers see your posts", on: false },
      { kind: "link", id: "blocked", icon: "shield", label: "Blocked people", value: "3" },
    ],
  },
  {
    title: "About",
    rows: [
      { kind: "link", id: "help", icon: "help", label: "Help" },
      { kind: "link", id: "terms", icon: "info", label: "Terms and privacy" },
    ],
  },
]

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("")

function IconTile({ icon }: { icon: IconName }) {
  return (
    <View className="size-9 items-center justify-center rounded-[10px] border border-border bg-background">
      <Icon name={icon} className="size-5 text-foreground" />
    </View>
  )
}

// The switch's picture. The row around it is the control, so this has no role of its own.
function SwitchTrack({ on }: { on: boolean }) {
  return (
    <View className={on ? "h-8 w-[52px] items-end justify-center rounded-full border border-primary bg-primary px-[3px]" : "h-8 w-[52px] items-start justify-center rounded-full border border-border bg-muted px-[3px]"}>
      <View className={on ? "size-6 rounded-full bg-primary-foreground" : "size-6 rounded-full bg-muted-foreground"} />
    </View>
  )
}

export function Settings({
  title = "Settings",
  account = { name: "Noor Hale", email: "noor@porthaven.example" },
  groups = GROUPS,
  footnote = "Porthaven 4.2.0",
  onAccount,
  onOpen,
  onToggle,
  onSignOut,
}: SettingsProps) {
  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="px-5 pb-8 pt-4">
        <Text accessibilityRole="header" className="text-[32px] font-bold leading-10 text-foreground">{title}</Text>

        <Pressable accessibilityRole="button" accessibilityLabel={`Account, ${account.name}, ${account.email}`} onPress={onAccount} className="mt-5 flex-row items-center gap-4 rounded-3xl border border-border bg-card p-4 active:bg-muted">
          <View className="size-14 items-center justify-center rounded-full border border-border bg-secondary">
            <Text className="text-xl font-bold text-secondary-foreground">{initialsOf(account.name)}</Text>
          </View>
          <View className="flex-1">
            <Text numberOfLines={1} className="text-[17px] font-semibold text-foreground">{account.name}</Text>
            <Text numberOfLines={1} className="mt-0.5 text-sm text-muted-foreground">{account.email}</Text>
          </View>
          <Icon name="chevron-right" className="size-5 text-muted-foreground" />
        </Pressable>

        {groups.map((group) => (
          <View key={group.title} className="mt-7">
            <Text accessibilityRole="header" className="px-1 text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">{group.title}</Text>
            <View className="mt-2 overflow-hidden rounded-3xl border border-border bg-card">
              {group.rows.map((row, index) => (
                <View key={row.id}>
                  {index > 0 ? <View className="ml-[68px] h-px bg-border" /> : null}
                  {row.kind === "switch" ? (
                    <Pressable
                      accessibilityRole="switch"
                      accessibilityLabel={row.hint ? `${row.label}, ${row.hint}` : row.label}
                      accessibilityState={{ checked: row.on }}
                      onPress={() => onToggle?.(row.id, !row.on)}
                      className="min-h-[60px] flex-row items-center gap-4 px-4 py-3 active:bg-muted"
                    >
                      <IconTile icon={row.icon} />
                      <View className="flex-1">
                        <Text className="text-base font-medium text-foreground">{row.label}</Text>
                        {row.hint ? <Text className="mt-0.5 text-[13px] leading-[18px] text-muted-foreground">{row.hint}</Text> : null}
                      </View>
                      <SwitchTrack on={row.on} />
                    </Pressable>
                  ) : (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={row.value ? `${row.label}, ${row.value}` : row.label}
                      onPress={() => onOpen?.(row.id)}
                      className="min-h-[60px] flex-row items-center gap-4 px-4 py-3 active:bg-muted"
                    >
                      <IconTile icon={row.icon} />
                      <Text numberOfLines={1} className="flex-1 text-base font-medium text-foreground">{row.label}</Text>
                      {row.value ? <Text numberOfLines={1} className="text-[15px] text-muted-foreground">{row.value}</Text> : null}
                      <Icon name="chevron-right" className="-ml-2 size-5 text-muted-foreground" />
                    </Pressable>
                  )}
                </View>
              ))}
            </View>
          </View>
        ))}

        {/* The theme has no warning colour, so this row stands apart instead: its own card, last, with its own icon. */}
        <Pressable accessibilityRole="button" accessibilityHint="Signs you out of this device" onPress={onSignOut} className="mt-7 min-h-[60px] flex-row items-center gap-4 rounded-3xl border border-border bg-card px-4 active:bg-muted">
          <View className="size-9 items-center justify-center rounded-[10px] bg-foreground">
            <Icon name="logout" className="size-5 text-background" />
          </View>
          <Text className="flex-1 text-base font-semibold text-foreground">Sign out</Text>
        </Pressable>

        {footnote ? <Text className="mt-5 text-center text-[13px] text-muted-foreground">{footnote}</Text> : null}
      </ScrollView>
    </View>
  )
}
