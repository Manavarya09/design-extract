import * as React from "react"

import { MotionDialog, type MotionDialogProps } from "../dialog"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<MotionDialogProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [done, setDone] = React.useState(false)
  usePlay(play, () => setOpen((o) => !o))
  const visit = VISITS[1]
  return (
    <Stage thumb={thumb} title="Cancel a visit" hint="Press the button. Press Escape, or the page behind, while it is still arriving.">
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="text-sm text-muted-foreground">
              {done ? "Cancelled. The slot is open again." : `${visit.what}, ${visit.time}, ${visit.room}`}
            </p>
          </div>
          <button type="button" data-motion-trigger="" className={BTN_QUIET} onClick={() => setOpen(true)}>
            Cancel visit
          </button>
        </div>
      </div>
      <MotionDialog
        {...feel}
        open={open}
        onOpenChange={setOpen}
        title={`Cancel ${visit.name}'s visit?`}
        footer={
          <>
            <button type="button" className={BTN_QUIET} onClick={() => setOpen(false)}>
              Keep it
            </button>
            <button type="button" className={BTN} onClick={() => { setDone(true); setOpen(false) }}>
              Cancel the visit
            </button>
          </>
        }
      >
        The {visit.time} slot goes back on the diary and the next person on the waiting list is offered it. {visit.name.split(" ")[0]} gets a text to say so.
      </MotionDialog>
    </Stage>
  )
}
