import * as React from "react"

import { NoConnection } from "../no-connection"

const NAMES: Record<string, string> = { plan: "Week 12 training plan", route: "Riverside loop, 8 km" }

export default function NoConnectionDemo() {
  const [busy, setBusy] = React.useState(false)
  const [tries, setTries] = React.useState(0)
  const [status, setStatus] = React.useState<string | undefined>()
  return (
    <NoConnection
      busy={busy}
      status={status}
      onRetry={() => {
        setBusy(true)
        setStatus(undefined)
        setTimeout(() => {
          setBusy(false)
          setTries(tries + 1)
          setStatus(tries === 0 ? "Still offline. Checked just now." : `Still offline. Checked ${tries + 1} times.`)
        }, 1100)
      }}
      onOpen={(id) => setStatus(`Opening ${NAMES[id]} from this phone.`)}
    />
  )
}
