import * as React from "react"

import { CircularProgress, type CircularProgressProps } from "../circular-progress"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<CircularProgressProps> & { play?: number; thumb?: boolean }) {
  const [here, setHere] = React.useState(2)
  const total = VISITS.length
  const all = here === total
  const next = () => setHere((n) => (n === total ? 0 : n + 1))
  usePlay(play, next)
  const words = `${here} of ${total} patients checked in`
  const upcoming = VISITS[here]

  return (
    <Stage thumb={thumb} title="Who is here" hint="Check in the next patient. The ring fills to each new count; the number changes at once.">
      <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
        <div className="flex items-center gap-5">
          <CircularProgress {...feel} value={here} max={total} label="Patients checked in" valueText={words}>
            <p className="text-lg leading-none font-pack-heading tabular-nums">
              {here}
              <span className="text-sm font-normal text-muted-foreground"> / {total}</span>
            </p>
          </CircularProgress>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium">{all ? "Everyone is here" : "Checked in this morning"}</p>
            <p className="mt-1 text-sm text-muted-foreground">{all ? "The last visit starts at 13:20." : `Next: ${upcoming.name}, ${upcoming.time}, ${upcoming.room}`}</p>
          </div>
        </div>
        <div className="mt-5 border-t border-border pt-5" data-motion-trigger="">
          <button type="button" className={BTN} onClick={next}>
            {all ? "Start a new morning" : "Check in next patient"}
          </button>
        </div>
      </div>
    </Stage>
  )
}
