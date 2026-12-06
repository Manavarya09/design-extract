import * as React from "react"

import { BlurIn, type BlurInProps } from "../blur-in"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<BlurInProps> & { play?: number; thumb?: boolean }) {
  const [shown, setShown] = React.useState(false)
  usePlay(play, () => setShown((s) => !s))
  const visit = VISITS[1]
  return (
    <Stage thumb={thumb} title="Read a patient note" hint="Press the button. Press it again while the note is still coming into focus.">
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">{`${visit.what}, ${visit.time}`}</p>
          </div>
          <button type="button" data-motion-trigger="" aria-expanded={shown} className={`${BTN_QUIET} shrink-0`} onClick={() => setShown((s) => !s)}>
            {shown ? "Hide note" : "Show note"}
          </button>
        </div>
        <div className="mt-4 border-t border-border pt-4">
          <p className="text-xs font-medium text-muted-foreground">Note from the front desk</p>
          <div className="mt-1 min-h-[3.25rem] sm:min-h-[2.75rem]">
            <BlurIn {...feel} show={shown}>
              <p className="text-sm leading-relaxed">{visit.note} Nervous about the drill.</p>
            </BlurIn>
          </div>
        </div>
      </div>
    </Stage>
  )
}
