import * as React from "react"

import { CreateAccount } from "../create-account"

export default function CreateAccountDemo() {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | undefined>()
  return (
    <CreateAccount
      initialValues={{ name: "Mara Lindqvist", email: "mara.lindqvist@example.com", password: "Harbour" }}
      busy={busy}
      error={error}
      onSubmit={() => {
        setError(undefined)
        setBusy(true)
        setTimeout(() => {
          setBusy(false)
          setError("An account already uses this email. Sign in instead, or use another address.")
        }, 900)
      }}
    />
  )
}
