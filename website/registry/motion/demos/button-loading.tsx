import * as React from "react"

import { LoadingButton, type LoadingButtonProps } from "../button-loading"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

type Step = "idle" | "saving" | "saved"

export default function Demo({ play, thumb, ...feel }: Partial<LoadingButtonProps> & { play?: number; thumb?: boolean }) {
  const [step, setStep] = React.useState<Step>("idle")
  const cancel = React.useRef<(() => void) | null>(null)
  const visit = VISITS[1]

  const finish = (next: Step) => {
    cancel.current?.()
    cancel.current = null
    setStep(next)
  }
  const save = () => {
    cancel.current?.()
    setStep("saving")
    // The diary takes a moment to answer.
    cancel.current = after(1800, () => finish("saved"))
  }
  React.useEffect(() => () => cancel.current?.(), [])
  usePlay(play, () => (step === "saving" ? finish("saved") : save()))

  return (
    <Stage thumb={thumb} title="Move a visit" hint="Press Move visit. The label makes room for the spinner and the button stays the width it was.">
      <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {visit.what}, {visit.room}
            </p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1.5 border-t border-border pt-4 text-sm">
          <dt className="text-muted-foreground">From</dt>
          <dd className="tabular-nums">Tuesday, {visit.time}</dd>
          <dt className="text-muted-foreground">To</dt>
          <dd className="tabular-nums">Thursday, 14:30</dd>
        </dl>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <div data-motion-trigger="">
            <LoadingButton {...feel} loading={step === "saving"} loadingLabel="Moving the visit" onClick={save}>
              Move visit
            </LoadingButton>
          </div>
          <button type="button" className={BTN_QUIET} onClick={() => finish("idle")}>
            Keep Tuesday
          </button>
        </div>
        <p className="mt-4 min-h-5 text-sm text-muted-foreground">
          {step === "saved" ? "Moved. Tomas gets a text with the new time." : step === "saving" ? "Writing it to the diary." : "Nothing is changed until you press Move visit."}
        </p>
      </div>
    </Stage>
  )
}
