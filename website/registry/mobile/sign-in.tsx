// designlang mobile: Sign in.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, Text, TextInput, View } from "react-native"

import { Icon } from "./lib/icons"

export type SignInProps = {
  /** The app's name, read out with the mark. */
  appName?: string
  title?: string
  lede?: string
  /** Called with what was typed once both fields pass the checks below. */
  onSubmit?: (values: { email: string; password: string }) => void
  /** Show the button as waiting, and stop a second press. */
  busy?: boolean
  /** A message from the server, such as a wrong password. */
  error?: string
  /** Offer Face ID under the form. Leave out to hide the button. */
  onFaceId?: () => void
  onForgot?: () => void
  onCreateAccount?: () => void
}

export function SignIn({
  appName = "Harbor",
  title = "Welcome back",
  lede = "Sign in to see today's bookings.",
  onSubmit,
  busy = false,
  error,
  onFaceId,
  onForgot,
  onCreateAccount,
}: SignInProps) {
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [shown, setShown] = React.useState(false)
  const [problems, setProblems] = React.useState<{ email?: string; password?: string }>({})

  const submit = () => {
    const next: { email?: string; password?: string } = {}
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Enter an email address, like you@example.com."
    if (password.length < 8) next.password = "Your password has at least 8 characters."
    setProblems(next)
    if (!next.email && !next.password) onSubmit?.({ email: email.trim(), password })
  }

  return (
    <View className="flex-1 bg-background px-6 pt-6">
      <View accessibilityRole="image" accessibilityLabel={appName} className="size-12 items-center justify-center rounded-2xl bg-primary">
        <View className="size-4 rounded-full border-[3px] border-primary-foreground" />
      </View>
      <Text accessibilityRole="header" className="mt-8 text-[30px] font-bold leading-9 text-foreground">{title}</Text>
      <Text className="mt-2 text-base leading-6 text-muted-foreground">{lede}</Text>

      {error ? (
        <View accessibilityRole="alert" className="mt-6 flex-row items-center gap-3 rounded-2xl border border-border bg-muted px-4 py-3">
          <Icon name="alert" className="size-5 text-foreground" />
          <Text className="flex-1 text-sm leading-5 text-foreground">{error}</Text>
        </View>
      ) : null}

      <View className="mt-8 gap-5">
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
          </View>
          {problems.email ? <Text accessibilityLiveRegion="polite" className="text-sm leading-5 text-foreground">{problems.email}</Text> : null}
        </View>

        <View className="gap-2">
          <Text className="text-sm font-medium text-foreground">Password</Text>
          <View className="h-[52px] flex-row items-center gap-3 rounded-2xl border border-input bg-card pl-4 pr-1">
            <Icon name="lock" className="size-5 text-muted-foreground" />
            <TextInput
              accessibilityLabel="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="At least 8 characters"
              secureTextEntry={!shown}
              autoCapitalize="none"
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={submit}
              className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground"
            />
            <Pressable accessibilityRole="button" accessibilityLabel={shown ? "Hide the password" : "Show the password"} onPress={() => setShown(!shown)} className="size-11 items-center justify-center rounded-full active:bg-muted">
              <Icon name={shown ? "eye-off" : "eye"} className="size-5 text-muted-foreground" />
            </Pressable>
          </View>
          {problems.password ? <Text accessibilityLiveRegion="polite" className="text-sm leading-5 text-foreground">{problems.password}</Text> : null}
          <Pressable accessibilityRole="link" onPress={onForgot} className="min-h-11 self-start justify-center active:opacity-60">
            <Text className="text-sm font-medium text-foreground underline">Forgot your password?</Text>
          </Pressable>
        </View>
      </View>

      <Pressable accessibilityRole="button" accessibilityState={{ busy, disabled: busy }} disabled={busy} onPress={submit} className="mt-4 h-[52px] items-center justify-center rounded-2xl bg-primary active:opacity-80 disabled:opacity-60">
        <Text className="text-base font-semibold text-primary-foreground">{busy ? "Signing in" : "Sign in"}</Text>
      </Pressable>

      {onFaceId ? (
        <Pressable accessibilityRole="button" onPress={onFaceId} className="mt-3 h-[52px] flex-row items-center justify-center gap-2 rounded-2xl border border-border bg-card active:bg-muted">
          <Icon name="faceid" className="size-5 text-foreground" />
          <Text className="text-base font-semibold text-foreground">Use Face ID</Text>
        </Pressable>
      ) : null}

      <View className="flex-1" />
      <View className="flex-row items-center justify-center gap-1 pb-4">
        <Text className="text-sm text-muted-foreground">New to {appName}?</Text>
        <Pressable accessibilityRole="link" onPress={onCreateAccount} className="min-h-11 justify-center active:opacity-60">
          <Text className="text-sm font-semibold text-foreground underline">Create an account</Text>
        </Pressable>
      </View>
    </View>
  )
}
