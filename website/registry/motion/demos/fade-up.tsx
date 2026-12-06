import * as React from "react"

import { FadeUp, type FadeUpProps } from "../fade-up"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<FadeUpProps> & { play?: number; thumb?: boolean }) {
  const [booked, setBooked] = React.useState(false)
  usePlay(play, () => setBooked((b) => !b))
  const visit = VISITS[1]
  const first = visit.name.split(" ")[0]
  return (
    <Stage thumb={thumb} title="Book a visit" hint="Press the button. Press it again while the confirmation is still rising.">
      <div className="min-h-[13.5rem]">
        <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
          <div className="flex items-center gap-3">
            <Initials>{visit.initials}</Initials>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{visit.name}</p>
              <p className="truncate text-sm text-muted-foreground">{`${visit.what}, Thursday at ${visit.time}`}</p>
            </div>
            <button type="button" data-motion-trigger="" className={booked ? BTN_QUIET : BTN} onClick={() => setBooked((b) => !b)}>
              {booked ? "Undo" : "Book visit"}
            </button>
          </div>
        </div>
        <div role="status" className="mt-3">
          <FadeUp {...feel} show={booked}>
            <div className="flex items-start gap-3 rounded-card border border-border bg-card p-4 text-card-foreground">
              <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                <svg viewBox="0 0 16 16" className="size-4">
                  <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-medium">Visit booked</p>
                <p className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
                  Thursday 12 December at {visit.time}, {visit.room}. {first} gets a text reminder the day before.
                </p>
              </div>
            </div>
          </FadeUp>
        </div>
      </div>
    </Stage>
  )
}
