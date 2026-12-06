import * as React from "react"

import { cn } from "@/lib/utils"

import { SharedAxis, type SharedAxisProps } from "../shared-axis"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Stage } from "./_harbor"

const KINDS = [
  { id: "check", name: "Check-up", line: "20 minutes with a dentist" },
  { id: "clean", name: "Hygienist", line: "30 minutes, scale and polish" },
  { id: "pain", name: "Something hurts", line: "The first free slot today" },
]
const TIMES = ["09:40", "10:10", "10:50", "11:30", "13:20", "14:00"]
const STEPS = ["What is the visit for?", "Choose a time", "Check the details"]
const CHOICE = "cursor-pointer rounded-button border text-left text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
const chosen = (on: boolean) => (on ? "border-transparent bg-primary text-primary-foreground" : "border-input bg-background text-foreground")

export default function Demo({ play, thumb, ...feel }: Partial<SharedAxisProps> & { play?: number; thumb?: boolean }) {
  const [step, setStep] = React.useState(0)
  const [kind, setKind] = React.useState("check")
  const [time, setTime] = React.useState("10:10")
  usePlay(play, () => setStep((s) => (s === 0 ? 1 : 0)))
  const what = KINDS.find((k) => k.id === kind) || KINDS[0]
  return (
    <Stage thumb={thumb} title="Book a visit" hint="Go to the next step, then back: the steps slide the way you are going." zoom={1.3}>
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <p className="text-sm text-muted-foreground tabular-nums">Step {step + 1} of 3</p>
        <SharedAxis {...feel} step={step} label="Booking" className="mt-1">
          <div {...(step === 1 ? { "data-motion-track": "" } : null)} className="min-h-[14.5rem]">
            <h3 className="text-base font-medium">{STEPS[step]}</h3>
            {step === 0 ? (
              <div role="group" aria-label="Kind of visit" className="mt-3 grid gap-2">
                {KINDS.map((k) => (
                  <button key={k.id} type="button" aria-pressed={k.id === kind} onClick={() => setKind(k.id)} className={cn(CHOICE, "px-3.5 py-2.5", chosen(k.id === kind))}>
                    <span className="block font-medium">{k.name}</span>
                    <span className="block opacity-80">{k.line}</span>
                  </button>
                ))}
              </div>
            ) : step === 1 ? (
              <div role="group" aria-label="Time on Thursday" className="mt-3">
                <p className="text-sm text-muted-foreground">Thursday 12 June, Room 2</p>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {TIMES.map((t) => (
                    <button key={t} type="button" aria-pressed={t === time} onClick={() => setTime(t)} className={cn(CHOICE, "h-10 text-center font-medium tabular-nums", chosen(t === time))}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <dl className="mt-3 divide-y divide-border border-y border-border text-sm">
                {[["Visit", what.name], ["When", `Thursday 12 June, ${time}`], ["Where", "Room 2"], ["Reminder", "Text, the day before"]].map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="min-w-0 truncate text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
        </SharedAxis>
        <div data-motion-trigger="" className="mt-4 flex justify-between gap-2 border-t border-border pt-4">
          <button type="button" disabled={step === 0} onClick={() => setStep((s) => Math.max(s - 1, 0))} className={cn(BTN_QUIET, "disabled:cursor-default disabled:opacity-50")}>
            Back
          </button>
          <button type="button" aria-disabled={step === 2} onClick={() => setStep((s) => Math.min(s + 1, 2))} className={cn(BTN, step === 2 && "cursor-default opacity-50")}>
            {step === 2 ? "Book visit" : "Next"}
          </button>
        </div>
      </div>
    </Stage>
  )
}
