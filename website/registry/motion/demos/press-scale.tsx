import * as React from "react"

import { PressScale, type PressScaleProps } from "../press-scale"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const QUIET = "border border-input bg-background text-foreground"

export default function Demo({ play, thumb, ...feel }: Partial<PressScaleProps> & { play?: number; thumb?: boolean }) {
  const [here, setHere] = React.useState(false)
  const [shown, setShown] = React.useState(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play is a short tap: down, then let go before the button has quite settled.
  usePlay(play, () => {
    stop.current?.()
    setShown(true)
    stop.current = after(260, () => {
      setShown(false)
      setHere((h) => !h)
    })
  })
  const visit = VISITS[0]
  return (
    <Stage thumb={thumb} title="Check a patient in" hint="Press the button and hold it, then let go. Space and Enter press it too." zoom={1.45}>
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">{here ? "Checked in. Waiting for Room 2." : `${visit.what}, ${visit.time}, ${visit.room}`}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4">
          <PressScale {...feel} data-motion-trigger="" data-motion-track="" pressed={shown || undefined} className="w-28" onClick={() => setHere((h) => !h)}>
            {here ? "Undo" : "Check in"}
          </PressScale>
          <PressScale {...feel} className={QUIET}>
            Move visit
          </PressScale>
        </div>
      </div>
    </Stage>
  )
}
