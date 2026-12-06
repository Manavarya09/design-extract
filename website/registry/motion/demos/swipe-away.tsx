import * as React from "react"

import { SwipeAway, type SwipeAwayProps } from "../swipe-away"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<SwipeAwayProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const trigger = React.useRef<HTMLButtonElement>(null)
  // Play shows the toast, then flicks it away.
  usePlay(play, () => setOpen((o) => !o))
  const who = VISITS[5]
  return (
    <Stage thumb={thumb} title="An earlier time" hint="Offer the slot, then drag the toast to either side: a nudge springs back, a real swipe sends it off." zoom={1.45}>
      <div data-motion-trigger="" className="relative h-80 overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between border-b border-border px-5 py-3.5">
          <p className="text-sm font-medium">Waiting list</p>
          <p className="text-sm text-muted-foreground">10:10 is free</p>
        </div>
        <div className="flex items-center gap-3 px-5 py-3.5">
          <Initials>{who.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{who.name}</p>
            <p className="truncate text-sm text-muted-foreground">{who.what}, booked for {who.time}</p>
          </div>
          <button ref={trigger} type="button" className={BTN_QUIET} onClick={() => setOpen(true)}>
            Offer 10:10
          </button>
        </div>
        <SwipeAway
          {...feel}
          open={open}
          onOpenChange={(next) => {
            // Dismissed from the keyboard, focus goes back to the button that sent it.
            if (!next && document.activeElement?.getAttribute("aria-label") === "Dismiss") trigger.current?.focus({ preventScroll: true })
            setOpen(next)
          }}
          title={`10:10 offered to ${who.name.split(" ")[0]}`}
          description="He has 30 minutes to take it."
        />
      </div>
    </Stage>
  )
}
