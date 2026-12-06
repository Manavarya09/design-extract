import * as React from "react"

import { SwapInPlace, type SwapInPlaceProps } from "../swap-in-place"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<SwapInPlaceProps> & { play?: number; thumb?: boolean }) {
  const [inside, setInside] = React.useState(false)
  usePlay(play, () => setInside((i) => !i))
  const visit = VISITS[0]
  return (
    <Stage thumb={thumb} title="Check a patient in" hint="Press the button and watch its label. Press again while the two are still crossing." zoom={1.6}>
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">{`${visit.what}, ${visit.time}, ${visit.room}`}</p>
          </div>
          <button type="button" data-motion-trigger="" className={`${BTN} w-[8.25rem] shrink-0 px-0`} onClick={() => setInside((i) => !i)}>
            <SwapInPlace {...feel} swapKey={inside ? "in" : "out"}>
              {inside ? (
                <>
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                    <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  Checked in
                </>
              ) : (
                "Check in"
              )}
            </SwapInPlace>
          </button>
        </div>
      </div>
      <p role="status" className="sr-only">
        {inside ? `${visit.name} is checked in.` : ""}
      </p>
    </Stage>
  )
}
