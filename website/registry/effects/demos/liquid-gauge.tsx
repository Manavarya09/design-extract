import * as React from "react"

import { LiquidGauge, type LiquidGaugeProps } from "../liquid-gauge"
import { useReducedMotion } from "../lib/fx"

// In a card nobody can drag it, so the level moves by itself.
const TOUR = [34, 88, 56, 96, 18, 72]

export default function Demo(props: LiquidGaugeProps & { thumb?: boolean }) {
  const { thumb, value: wanted = 72, ...rest } = props
  const [value, setValue] = React.useState(wanted)
  const reduced = useReducedMotion()
  React.useEffect(() => setValue(wanted), [wanted])
  React.useEffect(() => {
    if (!thumb || reduced) return
    let at = 0
    const timer = window.setInterval(() => {
      setValue(TOUR[at % TOUR.length])
      at++
    }, 1700)
    return () => window.clearInterval(timer)
  }, [thumb, reduced])

  if (thumb) {
    return (
      <div className="grid place-items-center">
        <LiquidGauge {...rest} value={value} readOnly className="text-[1.45rem]" />
      </div>
    )
  }
  return (
    <div className="grid place-items-center px-6 py-14">
      <div className="flex w-full max-w-3xl flex-wrap items-center justify-center gap-x-14 gap-y-8">
        <LiquidGauge {...rest} value={value} onValueChange={setValue} />
        <div className="max-w-[18rem]">
          <h2 className="text-title font-pack-heading">Message credits</h2>
          <p className="mt-3 text-body text-muted-foreground">
            Harbor sends a reminder the day before each visit. Drag the level up or down, shake it sideways, or use the arrow keys.
          </p>
        </div>
      </div>
    </div>
  )
}
