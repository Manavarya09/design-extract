import * as React from "react"

import { cn } from "@/lib/utils"

import { NestedDialog, type NestedDialogProps } from "../nested-dialog"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<NestedDialogProps> & { play?: number; thumb?: boolean }) {
  const [asking, setAsking] = React.useState(false)
  const [moved, setMoved] = React.useState<null | "text" | "quiet">(null)
  const [top, setTop] = React.useState(0)
  const first = React.useRef<HTMLDivElement>(null)
  // The second dialog sits a little below the top of the first, so the first shows above it.
  const ask = (next: boolean) => {
    const box = first.current?.getBoundingClientRect()
    if (next && box) setTop(Math.round(thumb ? box.top / 1.3 + 44 : box.top + 44))
    setAsking(next)
  }
  usePlay(play, () => ask(!asking))
  const visit = VISITS[1]
  const name = visit.name.split(" ")[0]
  const done = () => setAsking(false)
  return (
    <Stage thumb={thumb} title="Move a visit" hint="Press Move visit: a second dialog opens and the first steps back. Press Escape and it steps forward." zoom={1.3}>
      {/* The first dialog is shown in the page, already open, so the stage starts with it. */}
      <div ref={first} className={thumb ? "pb-16" : undefined} style={{ "--top": `${top}px` } as React.CSSProperties}>
        <NestedDialog {...feel} modal={false} open onOpenChange={() => {}} title={`Move ${visit.name}'s visit`} footer={
          <>
            <button type="button" className={BTN_QUIET} onClick={() => setMoved(null)}>
              Keep it
            </button>
            <button type="button" data-motion-trigger="" className={BTN} onClick={() => ask(true)}>
              Move visit
            </button>
          </>
        }>
          {moved ? `Moved to Friday at ${visit.time}. ${moved === "text" ? `${name} has been sent a text.` : `${name} has not been told yet.`}` : `From Thursday at ${visit.time} to Friday at ${visit.time}, ${visit.room}. ${visit.what}, forty minutes.`}
          <NestedDialog
            {...feel}
            open={asking}
            onOpenChange={ask}
            title={`Send ${name} a text?`}
            className={cn("mt-(--top) mb-auto w-[min(22rem,calc(100vw-2rem))]", thumb && "[zoom:1.3]")}
            footer={
              <>
                <button type="button" className={BTN_QUIET} onClick={() => { setMoved("quiet"); done() }}>
                  Not now
                </button>
                <button type="button" className={BTN} onClick={() => { setMoved("text"); done() }}>
                  Send text
                </button>
              </>
            }
          >
            {name} asked for a text rather than a call. It says the new day and time, and goes out now.
          </NestedDialog>
        </NestedDialog>
      </div>
    </Stage>
  )
}
