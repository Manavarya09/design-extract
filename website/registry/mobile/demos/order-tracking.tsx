import * as React from "react"

import { OrderTracking } from "../order-tracking"

// Each refresh moves the courier along: closer on the map, fewer minutes, and
// at the end the last step is done.
const STAGES = [
  { progress: 0.45, eta: "12 min", distance: "1.2 km away", step: 2 },
  { progress: 0.7, eta: "6 min", distance: "600 m away", step: 2 },
  { progress: 0.92, eta: "1 min", distance: "80 m away", step: 2 },
  { progress: 1, eta: "Delivered", distance: "At your door", step: 4 },
]

export default function OrderTrackingDemo() {
  const [stage, setStage] = React.useState(0)
  const [notice, setNotice] = React.useState<string | undefined>()
  const now = STAGES[stage]
  const arrived = stage === STAGES.length - 1
  return (
    <OrderTracking
      progress={now.progress}
      eta={now.eta}
      etaLabel={arrived ? "Your order" : "Arriving in"}
      etaTime={arrived ? "At 7:42 pm" : "Around 7:42 pm"}
      distance={now.distance}
      currentStep={now.step}
      notice={notice}
      onRefresh={() => {
        setStage((stage + 1) % STAGES.length)
        setNotice(undefined)
      }}
      onCall={() => setNotice("Calls are off in this preview. Send Dario a message.")}
      onMessage={() => setNotice("Dario has been told you are on your way down.")}
    />
  )
}
