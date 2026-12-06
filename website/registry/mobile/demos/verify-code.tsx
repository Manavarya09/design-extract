import * as React from "react"

import { VerifyCode } from "../verify-code"

const clock = (seconds: number) => `0:${String(seconds).padStart(2, "0")}`

export default function VerifyCodeDemo() {
  const [left, setLeft] = React.useState(24)
  const [busy, setBusy] = React.useState(false)
  const [error, setError] = React.useState<string | undefined>()

  React.useEffect(() => {
    if (left === 0) return
    const timer = setTimeout(() => setLeft(left - 1), 1000)
    return () => clearTimeout(timer)
  }, [left])

  return (
    <VerifyCode
      countdown={left > 0 ? clock(left) : undefined}
      busy={busy}
      error={error}
      onChange={() => setError(undefined)}
      onResend={() => setLeft(30)}
      onSubmit={() => {
        setBusy(true)
        setTimeout(() => {
          setBusy(false)
          setError("That code does not match. Check the email and try again.")
        }, 800)
      }}
    />
  )
}
