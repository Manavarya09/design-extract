import * as React from "react"

import { RideMap } from "../ride-map"

export default function RideMapDemo() {
  const [progress, setProgress] = React.useState(0.32)
  const [shared, setShared] = React.useState(false)

  // The car drives a little closer every few seconds until it is outside.
  React.useEffect(() => {
    if (progress >= 1) return
    const timer = setTimeout(() => setProgress((p) => Math.min(1, Math.round((p + 0.06) * 100) / 100)), 2500)
    return () => clearTimeout(timer)
  }, [progress])

  const minutes = Math.max(1, Math.round((1 - progress) * 6))
  const km = Math.max(0.1, (1 - progress) * 1.8)

  return <RideMap progress={progress} minutes={minutes} distance={`${km.toFixed(1)} km away`} shared={shared} onShare={() => setShared(!shared)} />
}
