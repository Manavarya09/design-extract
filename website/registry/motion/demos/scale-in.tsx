import * as React from "react"

import { ScaleIn, type ScaleInProps } from "../scale-in"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<ScaleInProps> & { play?: number; thumb?: boolean }) {
  const [found, setFound] = React.useState(false)
  usePlay(play, () => setFound((f) => !f))
  const visit = VISITS[5]
  return (
    <Stage thumb={thumb} title="Find an earlier slot" hint="Press the button. Press it again while the card is still growing.">
      <div className="min-h-[15.5rem]">
        <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
          <div className="flex items-center gap-3">
            <Initials>{visit.initials}</Initials>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{visit.name}</p>
              <p className="truncate text-sm text-muted-foreground">{`${visit.what}, ${visit.time}. Wants an earlier time.`}</p>
            </div>
          </div>
        </div>
        <button type="button" data-motion-trigger="" className={`${BTN_QUIET} mt-3`} onClick={() => setFound((f) => !f)}>
          {found ? "Hide the slot" : "Find an earlier slot"}
        </button>
        <div role="status" className="mt-2">
          <ScaleIn {...feel} show={found} origin="top left" className="w-64 max-w-full">
            <div className="rounded-card border border-border bg-popover p-4 text-popover-foreground">
              <p className="text-xs font-medium text-muted-foreground">Earliest free slot</p>
              <p className="mt-1 text-sm font-medium">Today at 11:10, Room 3</p>
              <button type="button" className={`${BTN} mt-3 h-9 w-full`}>
                Offer it to {visit.name.split(" ")[0]}
              </button>
            </div>
          </ScaleIn>
        </div>
      </div>
    </Stage>
  )
}
