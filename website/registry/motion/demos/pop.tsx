import * as React from "react"

import { Pop, type PopProps } from "../pop"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<PopProps> & { play?: number; thumb?: boolean }) {
  const [listed, setListed] = React.useState(false)
  usePlay(play, () => setListed((l) => !l))
  const visit = VISITS[5]
  return (
    <Stage thumb={thumb} title="Add to the waiting list" hint="Press the button and watch the count on Waiting list. Press again before it has settled.">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium">Thursday 12 December</p>
        <button type="button" className={`${BTN_QUIET} relative`}>
          Waiting list
          <span className="sr-only">{listed ? ", 1 person" : ", empty"}</span>
          <Pop {...feel} show={listed} className="absolute -top-2 -right-2">
            <span aria-hidden="true" className="grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.6875rem] leading-none font-semibold text-primary-foreground tabular-nums">
              1
            </span>
          </Pop>
        </button>
      </div>
      <div className="mt-4 rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">{`${visit.what}, ${visit.time}. Wants an earlier time.`}</p>
          </div>
        </div>
        <div className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4">
          <button type="button" data-motion-trigger="" className={listed ? BTN_QUIET : BTN} onClick={() => setListed((l) => !l)}>
            {listed ? "Take off the list" : "Add to waiting list"}
          </button>
          <p role="status" className="text-sm text-muted-foreground">
            {listed ? "On the list" : ""}
          </p>
        </div>
      </div>
    </Stage>
  )
}
