import * as React from "react"

import { TimedBar, type TimedBarProps } from "../timed-bar"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<TimedBarProps> & { play?: number; thumb?: boolean }) {
  // The visit is booked, cancelled with time left to undo, or cancelled for good.
  const [status, setStatus] = React.useState<"booked" | "undoable" | "cancelled">("booked")
  usePlay(play, () => setStatus((s) => (s === "undoable" ? "booked" : "undoable")))
  const visit = VISITS[1]
  return (
    <Stage thumb={thumb} title="Cancel, with time to undo" hint="Cancel the visit, then rest the pointer on the toast, or Tab to Undo: the bar waits for you." zoom={1.45}>
      <div className="relative h-80 overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between border-b border-border px-5 py-3.5">
          <p className="text-sm font-medium">Today</p>
          <p className="text-sm text-muted-foreground">{status === "booked" ? "6 visits" : "5 visits"}</p>
        </div>
        <div className="flex items-center gap-3 px-5 py-3.5">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">{status === "booked" ? `${visit.what}, ${visit.time}` : "Cancelled"}</p>
          </div>
          <button type="button" data-motion-trigger="" className={BTN_QUIET} onClick={() => setStatus((s) => (s === "booked" ? "undoable" : "booked"))}>
            {status === "booked" ? "Cancel visit" : "Book again"}
          </button>
        </div>
        <TimedBar
          {...feel}
          open={status === "undoable"}
          onOpenChange={(open) => setStatus((s) => (open ? "undoable" : s === "undoable" ? "cancelled" : s))}
          title="Visit cancelled"
          description={`The ${visit.time} slot is open again.`}
          action={{ label: "Undo", onClick: () => setStatus("booked") }}
        />
      </div>
    </Stage>
  )
}
