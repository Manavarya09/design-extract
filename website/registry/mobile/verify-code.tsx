// designlang mobile: Verify code.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, Text, View } from "react-native"

import { Icon, Path, Svg } from "./lib/icons"

export type VerifyCodeProps = {
  title?: string
  /** Where the code went: an email address or a phone number. */
  destination?: string
  /** How many digits the code has. */
  length?: number
  /** Time left before a new code can be sent, such as "0:24". Leave out to show the resend link. */
  countdown?: string
  /** Shown under the boxes when the code was wrong. The next digit starts a new code. */
  error?: string
  /** Show the button as waiting, and stop the keys. */
  busy?: boolean
  /** Called with the digits so far, each time one is added or removed. */
  onChange?: (code: string) => void
  /** Called with the full code when Verify is pressed. */
  onSubmit?: (code: string) => void
  onResend?: () => void
  onBack?: () => void
}

const ROWS = [["1", "2", "3"], ["4", "5", "6"], ["7", "8", "9"], ["", "0", "delete"]]

export function VerifyCode({
  title = "Enter the code",
  destination = "mara.lindqvist@example.com",
  length = 6,
  countdown,
  error,
  busy = false,
  onChange,
  onSubmit,
  onResend,
  onBack,
}: VerifyCodeProps) {
  const [code, setCode] = React.useState("")
  const full = code.length === length
  const wrong = Boolean(error) && full

  const set = (next: string) => {
    setCode(next)
    onChange?.(next)
  }
  const press = (key: string) => {
    if (busy) return
    if (key === "delete") set(wrong ? "" : code.slice(0, -1))
    else if (wrong) set(key)
    else if (!full) set(code + key)
  }

  return (
    <View className="flex-1 bg-background px-6 pb-4 pt-2">
      <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="-ml-3 size-11 items-center justify-center rounded-full active:bg-muted">
        <Icon name="chevron-left" className="size-6 text-foreground" />
      </Pressable>

      <Text accessibilityRole="header" className="mt-4 text-[30px] font-bold leading-9 text-foreground">{title}</Text>
      <Text className="mt-2 text-base leading-6 text-muted-foreground">
        We sent a {length}-digit code to <Text className="font-semibold text-foreground">{destination}</Text>.
      </Text>

      {/* Read as one thing: how much of the code is in, not six empty boxes. */}
      <View accessible accessibilityRole="text" accessibilityLabel={`Code: ${code.length} of ${length} digits entered${code ? `, ${code.split("").join(" ")}` : ""}`} className="mt-8 flex-row gap-2">
        {Array.from({ length }, (_, i) => {
          const digit = code[i]
          const next = i === code.length && !busy
          return (
            <View key={i} className={`h-[60px] flex-1 items-center justify-center rounded-2xl ${wrong ? "border-2 border-foreground bg-muted" : next ? "border-2 border-foreground bg-card" : "border border-input bg-card"}`}>
              {digit ? <Text className="text-2xl font-semibold text-foreground">{digit}</Text> : next ? <View className="h-6 w-0.5 rounded-full bg-primary" /> : null}
            </View>
          )
        })}
      </View>

      {wrong ? (
        <View accessibilityRole="alert" className="mt-3 flex-row items-center gap-2">
          <Icon name="alert" className="size-5 text-foreground" />
          <Text className="flex-1 text-sm font-medium leading-5 text-foreground">{error}</Text>
        </View>
      ) : null}

      <View className="mt-1 min-h-11 flex-row items-center gap-1">
        <Text className="text-sm text-muted-foreground">Did not get it?</Text>
        {countdown ? (
          <Text className="text-sm font-medium text-foreground">Send a new code in {countdown}</Text>
        ) : (
          <Pressable accessibilityRole="button" onPress={onResend} className="min-h-11 justify-center active:opacity-60">
            <Text className="text-sm font-semibold text-foreground underline">Send a new code</Text>
          </Pressable>
        )}
      </View>

      <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy || !full || wrong }} disabled={busy || !full || wrong} onPress={() => onSubmit?.(code)} className="mt-3 h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80 disabled:opacity-60">
        <Text className="text-base font-semibold text-primary-foreground">{busy ? "Checking" : "Verify"}</Text>
      </Pressable>

      <View className="flex-1" />

      {/* The screen's own keys, so the code is never hidden behind a keyboard. */}
      <View className="gap-2">
        {ROWS.map((row) => (
          <View key={row.join("")} className="flex-row gap-2">
            {row.map((key) =>
              key === "" ? (
                <View key="gap" className="h-[60px] flex-1" />
              ) : key === "delete" ? (
                <Pressable key={key} accessibilityRole="button" accessibilityLabel="Delete the last digit" accessibilityState={{ disabled: busy || !code }} disabled={busy || !code} onPress={() => press(key)} className="h-[60px] flex-1 items-center justify-center rounded-2xl active:bg-muted disabled:opacity-40">
                  <Svg viewBox="0 0 24 24" fill="none" className="size-7 text-foreground">
                    <Path d="M8.5 5.5h12v13h-12L3 12z" stroke="currentColor" strokeWidth={1.75} strokeLinejoin="round" />
                    <Path d="M11.5 9.5l5 5M16.5 9.5l-5 5" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" />
                  </Svg>
                </Pressable>
              ) : (
                <Pressable key={key} accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => press(key)} className="h-[60px] flex-1 items-center justify-center rounded-2xl border border-border bg-card active:bg-muted">
                  <Text className="text-2xl font-medium text-foreground">{key}</Text>
                </Pressable>
              ),
            )}
          </View>
        ))}
      </View>
    </View>
  )
}
