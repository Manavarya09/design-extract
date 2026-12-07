// designlang mobile: Create account.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Icon } from "./lib/icons"

export type CreateAccountValues = { name: string; email: string; password: string }

export type CreateAccountProps = {
  /** The app's name, used in the lede and the sign in line. */
  appName?: string
  title?: string
  lede?: string
  /** What the fields hold at first. */
  initialValues?: Partial<CreateAccountValues>
  /** Called once every field passes and the terms box is ticked. */
  onSubmit?: (values: CreateAccountValues) => void
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  /** A message from the server, such as an email that is already in use. */
  error?: string
  onBack?: () => void
  onTerms?: () => void
  onPrivacy?: () => void
  onSignIn?: () => void
}

const STRENGTH = ["Add a password", "Weak", "Fair", "Good", "Strong"]

export function CreateAccount({
  appName = "Harbor",
  title = "Create your account",
  lede = "It takes about a minute, and the first month is free.",
  initialValues,
  onSubmit,
  busy = false,
  error,
  onBack,
  onTerms,
  onPrivacy,
  onSignIn,
}: CreateAccountProps) {
  const [name, setName] = React.useState(initialValues?.name ?? "")
  const [email, setEmail] = React.useState(initialValues?.email ?? "")
  const [password, setPassword] = React.useState(initialValues?.password ?? "")
  const [shown, setShown] = React.useState(false)
  const [agreed, setAgreed] = React.useState(false)

  // The checklist is what the password must have. One more bar for going further.
  const needs = [
    { label: "8 or more characters", met: password.length >= 8 },
    { label: "A capital and a small letter", met: /[a-z]/.test(password) && /[A-Z]/.test(password) },
    { label: "A number", met: /\d/.test(password) },
  ]
  const extra = password.length >= 12 || /[^A-Za-z0-9]/.test(password)
  const met = needs.filter((n) => n.met).length
  const score = password ? Math.max(1, met + (met === needs.length && extra ? 1 : 0)) : 0
  const emailOk = /^\S+@\S+\.\S+$/.test(email.trim())
  const valid = name.trim().length > 1 && emailOk && met === needs.length && agreed
  const off = busy || !valid

  return (
    <View className="flex-1 bg-background">
      <ScrollView className="flex-1" contentContainerClassName="px-6 pb-6 pt-2">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={onBack} className="-ml-3 size-11 items-center justify-center rounded-full active:bg-muted">
          <Icon name="chevron-left" className="size-6 text-foreground" />
        </Pressable>
        <Text accessibilityRole="header" className="mt-2 text-[30px] font-bold leading-9 text-foreground">{title}</Text>
        <Text className="mt-2 text-base leading-6 text-muted-foreground">{lede}</Text>

        {error ? (
          <View accessibilityRole="alert" className="mt-5 flex-row items-center gap-3 rounded-2xl border border-border bg-muted px-4 py-3">
            <Icon name="alert" className="size-5 text-foreground" />
            <Text className="flex-1 text-sm leading-5 text-foreground">{error}</Text>
          </View>
        ) : null}

        <View className="mt-6 gap-4">
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">Name</Text>
            <View className="h-[52px] flex-row items-center gap-3 rounded-2xl border border-input bg-card px-4">
              <Icon name="user" className="size-5 text-muted-foreground" />
              <TextInput
                accessibilityLabel="Name"
                value={name}
                onChangeText={setName}
                placeholder="Your full name"
                autoCapitalize="words"
                autoComplete="name"
                returnKeyType="next"
                className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
              />
            </View>
          </View>

          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">Email</Text>
            <View className="h-[52px] flex-row items-center gap-3 rounded-2xl border border-input bg-card px-4">
              <Icon name="mail" className="size-5 text-muted-foreground" />
              <TextInput
                accessibilityLabel="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                returnKeyType="next"
                className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
              />
              {emailOk ? <Icon name="check" className="size-5 text-primary" /> : null}
            </View>
          </View>

          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">Password</Text>
            <View className="h-[52px] flex-row items-center gap-3 rounded-2xl border border-input bg-card pl-4 pr-1">
              <Icon name="lock" className="size-5 text-muted-foreground" />
              <TextInput
                accessibilityLabel="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Choose a password"
                secureTextEntry={!shown}
                autoCapitalize="none"
                autoComplete="new-password"
                returnKeyType="done"
                className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
              />
              <Pressable accessibilityRole="button" accessibilityLabel={shown ? "Hide the password" : "Show the password"} onPress={() => setShown(!shown)} className="size-11 items-center justify-center rounded-full active:bg-muted">
                <Icon name={shown ? "eye-off" : "eye"} className="size-5 text-muted-foreground" />
              </Pressable>
            </View>

            {/* The meter: four bars and a word, read out as one value. */}
            <View accessible accessibilityRole="progressbar" accessibilityLabel="Password strength" accessibilityValue={{ min: 0, max: 4, now: score, text: STRENGTH[score] }} className="mt-1 flex-row items-center gap-3">
              <View className="flex-1 flex-row gap-1.5">
                {[1, 2, 3, 4].map((bar) => (
                  <View key={bar} className={`h-1.5 flex-1 rounded-full ${bar <= score ? "bg-primary" : "bg-border"}`} />
                ))}
              </View>
              <Text className="w-[104px] text-right text-sm font-medium text-foreground">{STRENGTH[score]}</Text>
            </View>

            <View accessibilityLiveRegion="polite" className="mt-1 gap-2">
              {needs.map((need) => (
                <View key={need.label} accessible accessibilityLabel={`${need.met ? "Done" : "Still needed"}: ${need.label}`} className="flex-row items-center gap-3">
                  <View className={`size-5 items-center justify-center rounded-full ${need.met ? "bg-primary" : "border border-border bg-card"}`}>
                    {need.met ? <Icon name="check" strokeWidth={2.5} className="size-3 text-primary-foreground" /> : null}
                  </View>
                  <Text className={`text-sm leading-5 ${need.met ? "text-foreground" : "text-muted-foreground"}`}>{need.label}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>

        <View className="mt-4 flex-row items-center gap-1">
          <Pressable accessibilityRole="checkbox" accessibilityLabel="I agree to the terms and the privacy policy" accessibilityState={{ checked: agreed }} onPress={() => setAgreed(!agreed)} className="-ml-2.5 size-11 items-center justify-center active:opacity-70">
            <View className={`size-6 items-center justify-center rounded-lg ${agreed ? "bg-primary" : "border border-input bg-card"}`}>
              {agreed ? <Icon name="check" strokeWidth={2.5} className="size-4 text-primary-foreground" /> : null}
            </View>
          </Pressable>
          <Text className="flex-1 text-sm leading-5 text-muted-foreground">
            I agree to the{" "}
            <Text accessibilityRole="link" onPress={onTerms} className="font-medium text-foreground underline">terms</Text>
            {" "}and the{" "}
            <Text accessibilityRole="link" onPress={onPrivacy} className="font-medium text-foreground underline">privacy policy</Text>.
          </Text>
        </View>
      </ScrollView>

      <View className="border-t border-border bg-background px-6 pb-2 pt-3">
        <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: off }} disabled={off} onPress={() => onSubmit?.({ name: name.trim(), email: email.trim(), password })} className="h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80 disabled:opacity-60">
          <Text className="text-base font-semibold text-primary-foreground">{busy ? "Creating your account" : "Create account"}</Text>
        </Pressable>
        <View className="flex-row items-center justify-center gap-1">
          <Text className="text-sm text-muted-foreground">Already use {appName}?</Text>
          <Pressable accessibilityRole="link" onPress={onSignIn} className="min-h-11 justify-center active:opacity-60">
            <Text className="text-sm font-semibold text-foreground underline">Sign in</Text>
          </Pressable>
        </View>
      </View>
    </View>
  )
}
