import * as React from "react"

import { SuccessButton, type SuccessButtonProps } from "../success-state"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<SuccessButtonProps> & { play?: number; thumb?: boolean }) {
  const [done, setDone] = React.useState(false)
  const [sent, setSent] = React.useState(0)
  const visit = VISITS[1]
  const send = () => {
    setDone(true)
    setSent((n) => n + 1)
  }
  usePlay(play, () => (done ? setDone(false) : send()))

  return (
    <Stage thumb={thumb} title="Remind a patient" hint="Send the reminder. The button says it worked, holds for a moment and is ready again.">
      <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {visit.what}, {visit.time}, {visit.room}
            </p>
          </div>
        </div>
        <p className="mt-4 border-t border-border pt-4 text-sm leading-relaxed text-muted-foreground">{visit.note}</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <div data-motion-trigger="">
            <SuccessButton {...feel} done={done} onDoneChange={setDone} doneLabel="Sent" onClick={send}>
              Send reminder
            </SuccessButton>
          </div>
          <button type="button" className={BTN_QUIET}>
            Call instead
          </button>
        </div>
        <p className="mt-4 text-sm text-muted-foreground tabular-nums">
          {sent === 0 ? "No reminder sent today." : sent === 1 ? "1 text reminder sent today." : `${sent} text reminders sent today.`}
        </p>
      </div>
    </Stage>
  )
}
