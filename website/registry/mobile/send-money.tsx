// designlang mobile: Send money.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons and drawings in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"

export type SendMoneyRecipient = {
  id: string
  /** The full name. The avatar shows its initials, and the row its first word. */
  name: string
}

export type SendMoneyProps = {
  title?: string
  recipients?: SendMoneyRecipient[]
  /** Who is picked when the screen opens. Falls back to the first. */
  defaultRecipientId?: string
  /** What the person has to send, as a number. A larger amount shows a warning and cannot be sent. */
  balance?: number
  /** Written before every amount. */
  currency?: string
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  /** Called with the amount as a number, once it is above zero and within the balance. */
  onSend?: (payment: { recipientId: string; amount: number; note: string }) => void
  onClose?: () => void
}

const DEFAULT_RECIPIENTS: SendMoneyRecipient[] = [
  { id: "priya", name: "Priya Raman" },
  { id: "tomas", name: "Tomas Lindqvist" },
  { id: "adaeze", name: "Adaeze Obi" },
  { id: "marco", name: "Marco Bellini" },
  { id: "sun", name: "Sun Hee Park" },
  { id: "noor", name: "Noor Aziz" },
]

const KEYS = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], [".", "0", "delete"]]

const money = (amount: number, currency: string) => {
  const [whole, cents] = amount.toFixed(2).split(".")
  return `${currency}${whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",")}.${cents}`
}

const initials = (name: string) => name.split(" ").filter(Boolean).map((word) => word[0]).slice(0, 2).join("").toUpperCase()

export function SendMoney({
  title = "Send money",
  recipients = DEFAULT_RECIPIENTS,
  defaultRecipientId,
  balance = 1240.5,
  currency = "$",
  busy = false,
  onSend,
  onClose,
}: SendMoneyProps) {
  const [recipientId, setRecipientId] = React.useState(defaultRecipientId ?? recipients[0]?.id ?? "")
  // The amount as typed, such as "12." or "12.5", so the keypad can show a half-typed number.
  const [typed, setTyped] = React.useState("")
  const [note, setNote] = React.useState("")

  const amount = Number(typed) || 0
  const over = amount > balance
  const recipient = recipients.find((person) => person.id === recipientId)
  const first = recipient?.name.split(" ")[0] ?? ""
  const blocked = busy || amount === 0 || over || !recipient

  const press = (key: string) => {
    setTyped((now) => {
      if (key === "delete") return now.slice(0, -1)
      if (key === ".") return now.includes(".") ? now : `${now || "0"}.`
      const [whole, cents] = now.split(".")
      if (cents !== undefined) return cents.length >= 2 ? now : now + key
      if (whole === "0" || whole === "") return key
      return whole.length >= 6 ? now : now + key
    })
  }

  const [whole, cents] = typed.split(".")
  const shown = `${(whole || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ",")}${cents !== undefined ? `.${cents}` : ""}`

  return (
    <View className="flex-1 bg-background">
      <View className="flex-row items-center px-5 pb-1 pt-2">
        <Text accessibilityRole="header" className="flex-1 text-[30px] font-bold leading-9 text-foreground">{title}</Text>
        {onClose ? (
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} className="-mr-1 size-11 items-center justify-center rounded-full bg-muted active:opacity-70">
            <Icon name="x" className="size-5 text-foreground" />
          </Pressable>
        ) : null}
      </View>

      <View>
        <ScrollView horizontal accessibilityRole="radiogroup" accessibilityLabel="Send to" contentContainerClassName="gap-1 px-3 pt-3">
          {recipients.map((person) => {
            const on = person.id === recipientId
            return (
              <Pressable
                key={person.id}
                accessibilityRole="radio"
                accessibilityLabel={person.name}
                accessibilityState={{ checked: on }}
                onPress={() => setRecipientId(person.id)}
                className="w-[68px] items-center gap-1.5 active:opacity-70"
              >
                <View className={on ? "size-[60px] items-center justify-center rounded-full border-2 border-primary" : "size-[60px] items-center justify-center rounded-full border-2 border-background"}>
                  <View className={on ? "size-[50px] items-center justify-center rounded-full bg-primary" : "size-[50px] items-center justify-center rounded-full bg-secondary"}>
                    <Text className={on ? "text-base font-semibold text-primary-foreground" : "text-base font-semibold text-secondary-foreground"}>{initials(person.name)}</Text>
                  </View>
                </View>
                <Text numberOfLines={1} className={on ? "text-[13px] font-semibold text-foreground" : "text-[13px] text-muted-foreground"}>{person.name.split(" ")[0]}</Text>
              </Pressable>
            )
          })}
        </ScrollView>
      </View>

      <View className="flex-1 items-center justify-center px-6">
        <View accessibilityLabel={`Amount ${currency}${shown}`} accessibilityLiveRegion="polite" className="flex-row items-start justify-center">
          <Text className={typed ? "mt-2 text-[28px] font-semibold leading-8 text-foreground" : "mt-2 text-[28px] font-semibold leading-8 text-muted-foreground"}>{currency}</Text>
          <Text numberOfLines={1} className={typed ? "text-[60px] font-bold leading-[68px] tracking-tight text-foreground" : "text-[60px] font-bold leading-[68px] tracking-tight text-muted-foreground"}>{shown}</Text>
        </View>
        {over ? (
          <View accessibilityRole="alert" className="mt-1 flex-row items-center gap-2 rounded-full bg-muted px-3 py-1.5">
            <Icon name="alert" className="size-4 text-foreground" />
            <Text className="text-sm font-medium text-foreground">More than your balance of {money(balance, currency)}</Text>
          </View>
        ) : (
          <View className="mt-1 flex-row items-center gap-2 px-3 py-1.5">
            <Icon name="wallet" className="size-4 text-muted-foreground" />
            <Text className="text-sm text-muted-foreground">Balance {money(balance, currency)}</Text>
          </View>
        )}
      </View>

      <View className="px-5 pb-5">
        <View className="h-12 flex-row items-center gap-3 rounded-2xl border border-input bg-card px-4">
          <Icon name="edit" className="size-5 text-muted-foreground" />
          <TextInput
            accessibilityLabel="Note"
            value={note}
            onChangeText={setNote}
            placeholder={first ? `Add a note for ${first}` : "Add a note"}
            maxLength={80}
            returnKeyType="done"
            className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
          />
        </View>

        <View className="mt-3 gap-2">
          {KEYS.map((row) => (
            <View key={row[0]} className="flex-row gap-2">
              {row.map((key) => (
                <Pressable
                  key={key}
                  accessibilityRole="button"
                  accessibilityLabel={key === "delete" ? "Delete the last digit" : key === "." ? "Decimal point" : key}
                  onPress={() => press(key)}
                  className={key === "delete" || key === "." ? "h-[52px] flex-1 items-center justify-center rounded-2xl active:bg-muted" : "h-[52px] flex-1 items-center justify-center rounded-2xl bg-muted active:opacity-60"}
                >
                  {key === "delete" ? (
                    <Svg viewBox="0 0 24 24" fill="none" className="size-7 text-foreground" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                      <Path d="M9 5.500h11.500v13H9L3 12z" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" />
                      <Path d="M11.500 9.500l5 5M16.500 9.500l-5 5" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
                    </Svg>
                  ) : (
                    <Text className="text-2xl font-medium text-foreground">{key}</Text>
                  )}
                </Pressable>
              ))}
            </View>
          ))}
        </View>

        <Pressable
          accessibilityRole="button"
          accessibilityState={{ busy, disabled: blocked }}
          disabled={blocked}
          onPress={() => recipient && onSend?.({ recipientId: recipient.id, amount, note: note.trim() })}
          className="mt-4 h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-primary active:opacity-80 disabled:opacity-60"
        >
          <Icon name="send" className="size-5 text-primary-foreground" />
          <Text numberOfLines={1} className="text-[17px] font-semibold text-primary-foreground">
            {busy ? "Sending" : amount > 0 && !over && first ? `Send ${money(amount, currency)} to ${first}` : "Send"}
          </Text>
        </Pressable>
      </View>
    </View>
  )
}
