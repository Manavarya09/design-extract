// designlang mobile: Edit profile.
// A React Native screen styled with NativeWind class names.
// Needs react-native-svg, for the icons in ./lib/icons.

import * as React from "react"
import { Pressable, ScrollView, Text, TextInput, View } from "react-native"

import { Icon } from "./lib/icons"

export type EditProfileValues = { name: string; username: string; bio: string }

export type EditProfileProps = {
  /** What the fields start with. Save stays off until something differs from this. */
  initial?: EditProfileValues
  /** The most characters the bio may have. */
  bioLimit?: number
  /** The link shown in the last row, such as a website. Leave out to show "Add a link". */
  link?: string
  /**
   * What the server says about the typed username. The screen checks the
   * shape itself (3 to 20 letters, numbers, dots or underscores) and only
   * shows this once the shape is right.
   */
  usernameStatus?: "checking" | "available" | "taken"
  /** Called with each new username whose shape is right, so the caller can look it up. */
  onUsernameChange?: (username: string) => void
  /** Show Save as waiting, and stop a second press. */
  saving?: boolean
  onSave?: (values: EditProfileValues) => void
  onCancel?: () => void
  onChangePhoto?: () => void
  onEditLink?: () => void
}

const initialsOf = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((word) => word[0].toUpperCase()).join("")

const FIELD = "rounded-2xl border border-input bg-card px-4"

export function EditProfile({
  initial = { name: "Noor Hale", username: "noor.hale", bio: "Walks, small buildings and the sea. Posting one picture a day from Port Avery." },
  bioLimit = 160,
  link = "noorhale.example",
  usernameStatus,
  onUsernameChange,
  saving = false,
  onSave,
  onCancel,
  onChangePhoto,
  onEditLink,
}: EditProfileProps) {
  const [saved, setSaved] = React.useState(initial)
  const [name, setName] = React.useState(initial.name)
  const [username, setUsername] = React.useState(initial.username)
  const [bio, setBio] = React.useState(initial.bio)

  const shapeOk = /^[a-z0-9._]{3,20}$/.test(username)
  const sameUsername = username === saved.username
  const changed = name !== saved.name || !sameUsername || bio !== saved.bio
  const usernameOk = sameUsername || (shapeOk && usernameStatus === "available")
  const canSave = changed && !saving && name.trim().length > 0 && usernameOk && bio.length <= bioLimit

  const typeUsername = (text: string) => {
    const next = text.toLowerCase().replace(/\s/g, "")
    setUsername(next)
    if (/^[a-z0-9._]{3,20}$/.test(next) && next !== saved.username) onUsernameChange?.(next)
  }

  const save = () => {
    const values = { name: name.trim(), username, bio }
    setName(values.name)
    setSaved(values)
    onSave?.(values)
  }

  // The line under the username: nothing to say while it is still the saved one.
  let line: { icon: "check" | "x" | "clock" | "info"; words: string } | null = null
  if (!sameUsername) {
    if (!shapeOk) line = { icon: "info", words: "Use 3 to 20 lowercase letters, numbers, dots or underscores." }
    else if (usernameStatus === "available") line = { icon: "check", words: `@${username} is available.` }
    else if (usernameStatus === "taken") line = { icon: "x", words: `@${username} is taken. Try another.` }
    else line = { icon: "clock", words: "Checking that name" }
  }

  const left = bioLimit - bio.length

  return (
    <View className="flex-1 bg-background">
      <View className="h-14 flex-row items-center justify-between border-b border-border px-3">
        <Pressable accessibilityRole="button" onPress={onCancel} className="min-h-11 min-w-11 justify-center px-2 active:opacity-60">
          <Text className="text-base text-foreground">Cancel</Text>
        </Pressable>
        <Text accessibilityRole="header" className="text-[17px] font-semibold text-foreground">Edit profile</Text>
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: !canSave, busy: saving }} disabled={!canSave} onPress={save} className={canSave ? "h-11 min-w-[68px] items-center justify-center rounded-full bg-primary px-4 active:opacity-80" : "h-11 min-w-[68px] items-center justify-center rounded-full bg-muted px-4"}>
          <Text className={canSave ? "text-[15px] font-semibold text-primary-foreground" : "text-[15px] font-semibold text-muted-foreground"}>{saving ? "Saving" : "Save"}</Text>
        </Pressable>
      </View>

      <ScrollView className="flex-1" keyboardShouldPersistTaps="handled" contentContainerClassName="px-5 pb-8 pt-6">
        <View className="items-center">
          <View className="size-24">
            <View accessibilityRole="image" accessibilityLabel="Your picture" className="size-24 items-center justify-center rounded-full border border-border bg-secondary">
              <Text className="text-[34px] font-bold text-secondary-foreground">{initialsOf(name) || "?"}</Text>
            </View>
            <View className="absolute -bottom-0.5 -right-0.5 size-8 items-center justify-center rounded-full border-2 border-background bg-primary">
              <Icon name="camera" className="size-4 text-primary-foreground" />
            </View>
          </View>
          <Pressable accessibilityRole="button" onPress={onChangePhoto} className="mt-1 min-h-11 justify-center px-3 active:opacity-60">
            <Text className="text-[15px] font-semibold text-foreground underline">Change photo</Text>
          </Pressable>
        </View>

        <View className="mt-3 gap-5">
          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">Name</Text>
            <View className={`h-[52px] justify-center ${FIELD}`}>
              <TextInput accessibilityLabel="Name" value={name} onChangeText={setName} placeholder="Your name" autoComplete="name" returnKeyType="next" className="h-full text-base text-foreground placeholder:text-muted-foreground" />
            </View>
          </View>

          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">Username</Text>
            <View className={`h-[52px] flex-row items-center gap-0.5 ${FIELD}`}>
              <Text className="text-base text-muted-foreground">@</Text>
              <TextInput accessibilityLabel="Username" value={username} onChangeText={typeUsername} placeholder="username" autoCapitalize="none" autoComplete="off" maxLength={20} returnKeyType="next" className="h-full flex-1 text-base text-foreground placeholder:text-muted-foreground" />
            </View>
            {line ? (
              <View accessibilityLiveRegion="polite" className="flex-row items-start gap-2">
                <Icon name={line.icon} strokeWidth={2} className={line.icon === "check" ? "mt-0.5 size-4 text-primary" : "mt-0.5 size-4 text-muted-foreground"} />
                <Text className="flex-1 text-sm leading-5 text-foreground">{line.words}</Text>
              </View>
            ) : null}
          </View>

          <View className="gap-2">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-medium text-foreground">Bio</Text>
              <Text accessibilityLabel={left >= 0 ? `${left} characters left` : `${-left} characters over the limit`} className={left >= 0 ? "text-[13px] text-muted-foreground" : "text-[13px] font-semibold text-foreground"}>{bio.length} / {bioLimit}</Text>
            </View>
            <View className={`h-[132px] py-3 ${FIELD}`}>
              <TextInput accessibilityLabel="Bio" value={bio} onChangeText={setBio} placeholder="A line or two about you" multiline numberOfLines={5} textAlignVertical="top" className="h-full text-base leading-[22px] text-foreground placeholder:text-muted-foreground" />
            </View>
            {left < 0 ? <Text accessibilityLiveRegion="polite" className="text-sm leading-5 text-foreground">Shorten your bio by {-left} {left === -1 ? "character" : "characters"} to save.</Text> : null}
          </View>

          <View className="gap-2">
            <Text className="text-sm font-medium text-foreground">Link</Text>
            <Pressable accessibilityRole="button" accessibilityLabel={link ? `Link, ${link}` : "Add a link"} onPress={onEditLink} className="h-[52px] flex-row items-center gap-3 rounded-2xl border border-border bg-card pl-4 pr-3 active:bg-muted">
              <Icon name="globe" className="size-5 text-muted-foreground" />
              <Text numberOfLines={1} className={link ? "flex-1 text-base text-foreground" : "flex-1 text-base text-muted-foreground"}>{link || "Add a link"}</Text>
              <Icon name="chevron-right" className="size-5 text-muted-foreground" />
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </View>
  )
}
