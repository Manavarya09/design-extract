import * as React from "react"

import { Plans } from "../plans"

export default function PlansDemo() {
  const [planId, setPlanId] = React.useState("yearly")
  const [busy, setBusy] = React.useState(false)
  const [started, setStarted] = React.useState(false)
  return (
    <Plans
      planId={planId}
      onPlanChange={setPlanId}
      busy={busy}
      buttonLabel={started ? "Trial started" : "Start free trial"}
      onStart={() => {
        setBusy(true)
        setTimeout(() => {
          setBusy(false)
          setStarted(true)
        }, 900)
      }}
    />
  )
}
