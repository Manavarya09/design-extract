import * as React from "react"

import { cn } from "@/lib/utils"

import { StepProgress, type StepProgressProps } from "../step-progress"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Stage } from "./_harbor"

const STEPS = ["Patient", "Time", "Room", "Confirm"]
const LINES = [
  ["Who is the visit for?", "Ravi Sandhu, a new patient. His forms are filled in."],
  ["When?", "Thursday at 11:30, a consultation of thirty minutes."],
  ["Where?", "Room 2 is free from 11:15 until 12:30."],
  ["Ready to book", "Ravi gets a text now and a reminder the day before."],
]

export default function Demo({ play, thumb, ...feel }: Partial<StepProgressProps> & { play?: number; thumb?: boolean }) {
  const [step, setStep] = React.useState(0)
  usePlay(play, () => setStep((s) => (s === 0 ? 1 : s - 1)))
  const last = step === STEPS.length - 1
  return (
    <Stage thumb={thumb} title="Book a visit" hint="Press Next: the line runs to the next step and the marker pops when it gets there. Press Back while it is still running.">
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <StepProgress {...feel} steps={STEPS} value={step} label="Booking steps" />
        <div className="mt-5 border-t border-border pt-4">
          <p className="text-sm font-medium">{LINES[step][0]}</p>
          <p className="mt-1 text-sm text-muted-foreground">{LINES[step][1]}</p>
          {thumb ? null : (
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" className={cn(BTN_QUIET, step === 0 && "cursor-default opacity-50")} aria-disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
                Back
              </button>
              <button type="button" data-motion-trigger="" className={BTN} onClick={() => setStep((s) => (last ? 0 : s + 1))}>
                {last ? "Book the visit" : "Next"}
              </button>
            </div>
          )}
        </div>
      </div>
    </Stage>
  )
}
