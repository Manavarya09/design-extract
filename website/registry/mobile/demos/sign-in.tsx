import * as React from "react"

import { SignIn } from "../sign-in"

export default function SignInDemo() {
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | undefined>()
  return (
    <SignIn
      busy={busy}
      error={error}
      onFaceId={() => setError("Face ID is not set up in this preview. Use your password.")}
      onSubmit={() => {
        setError(undefined)
        setBusy(true)
        setTimeout(() => {
          setBusy(false)
          setError("That password does not match this email. Try again, or reset it.")
        }, 900)
      }}
    />
  )
}
