import * as React from "react"

import { Fade, type FadeProps } from "../fade"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<FadeProps> & { play?: number; thumb?: boolean }) {
  const [arrived, setArrived] = React.useState(false)
  usePlay(play, () => setArrived((a) => !a))
  const visit = VISITS[0]
  return (
    <Stage thumb={thumb} title="Mark a patient as arrived" hint="Press the button. Press it again while the chip is still fading: it turns round.">
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">{`${visit.what}, ${visit.time}, ${visit.room}`}</p>
          </div>
        </div>
        <div className="mt-4 flex min-h-10 items-center justify-between gap-3 border-t border-border pt-4">
          <button type="button" data-motion-trigger="" className={arrived ? BTN_QUIET : BTN} onClick={() => setArrived((a) => !a)}>
            {arrived ? "Undo" : "Mark as arrived"}
          </button>
          <div role="status">
            <Fade {...feel} show={arrived}>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background py-1 pr-3 pl-2 text-xs font-medium whitespace-nowrap text-foreground">
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5">
                  <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
                Arrived 09:36
              </span>
            </Fade>
          </div>
        </div>
      </div>
    </Stage>
  )
}
