import * as React from "react"

import { EditProfile } from "../edit-profile"

// Names somebody else already has, so the "taken" line can be seen: try "ines".
const TAKEN = ["ines", "tomas", "wren", "odile", "noor"]

export default function EditProfileDemo() {
  const [status, setStatus] = React.useState<"checking" | "available" | "taken">("checking")
  const [saving, setSaving] = React.useState(false)
  const timer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  React.useEffect(() => () => clearTimeout(timer.current), [])

  return (
    <EditProfile
      usernameStatus={status}
      saving={saving}
      onUsernameChange={(username) => {
        setStatus("checking")
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setStatus(TAKEN.includes(username) ? "taken" : "available"), 500)
      }}
      onSave={() => {
        setSaving(true)
        setTimeout(() => setSaving(false), 700)
      }}
    />
  )
}
