import * as React from "react"

import { Settings, type SettingsGroup } from "../settings"

const THEMES = ["System", "Light", "Dark"]
const LANGUAGES = ["English", "Español", "Deutsch"]

export default function SettingsDemo() {
  const [on, setOn] = React.useState<Record<string, boolean>>({ push: true, digest: false, private: false })
  const [theme, setTheme] = React.useState(0)
  const [language, setLanguage] = React.useState(0)
  const [signedOut, setSignedOut] = React.useState(false)

  const groups: SettingsGroup[] = [
    {
      title: "Notifications",
      rows: [
        { kind: "switch", id: "push", icon: "bell", label: "Push notifications", on: on.push },
        { kind: "switch", id: "digest", icon: "mail", label: "Weekly email", hint: "A summary every Monday", on: on.digest },
      ],
    },
    {
      title: "Appearance",
      rows: [
        { kind: "link", id: "theme", icon: "moon", label: "Theme", value: THEMES[theme] },
        { kind: "link", id: "language", icon: "globe", label: "Language", value: LANGUAGES[language] },
      ],
    },
    {
      title: "Privacy",
      rows: [
        { kind: "switch", id: "private", icon: "lock", label: "Private account", hint: "Only followers see your posts", on: on.private },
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

  return (
    <Settings
      groups={groups}
      footnote={signedOut ? "You are signed out in this preview." : "Porthaven 4.2.0"}
      onToggle={(id, next) => setOn((was) => ({ ...was, [id]: next }))}
      onOpen={(id) => {
        // A real app would open a screen; here the value steps through its choices.
        if (id === "theme") setTheme((theme + 1) % THEMES.length)
        if (id === "language") setLanguage((language + 1) % LANGUAGES.length)
      }}
      onSignOut={() => setSignedOut(true)}
    />
  )
}
