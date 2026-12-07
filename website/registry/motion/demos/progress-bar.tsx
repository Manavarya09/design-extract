import * as React from "react"

import { ProgressBar, type ProgressBarProps } from "../progress-bar"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS } from "./_harbor"

const FORMS = ["Contact details", "Medical history", "Consent to treatment", "Insurance card", "X-ray referral"]

export default function Demo({ play, thumb, ...feel }: Partial<ProgressBarProps> & { play?: number; thumb?: boolean }) {
  const [done, setDone] = React.useState(0)
  const patient = VISITS[3]
  const all = done === FORMS.length
  const next = () => setDone((n) => (n === FORMS.length ? 0 : n + 1))
  usePlay(play, next)
  const words = `${done} of ${FORMS.length} forms uploaded`

  return (
    <Stage thumb={thumb} title="Forms before a first visit" hint="Upload the forms one at a time. The bar eases to each new value and never goes back.">
      <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{patient.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{patient.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              New patient, {patient.time}, {patient.room}
            </p>
          </div>
        </div>
        <div className="mt-5 flex items-baseline justify-between gap-4 text-sm">
          <p className="font-medium">{all ? "All forms are in" : words}</p>
          <p className="text-muted-foreground tabular-nums">{Math.round((done / FORMS.length) * 100)}%</p>
        </div>
        <ProgressBar {...feel} className="mt-2.5" value={done} max={FORMS.length} label="Forms uploaded" valueText={words} />
        {thumb ? null : (
          <ul className="mt-5 divide-y divide-border border-t border-border text-sm">
            {FORMS.map((form, i) => (
              <li key={form} className="flex items-baseline justify-between gap-4 py-2.5">
                <span>{form}</span>
                <span className="text-muted-foreground">{i < done ? "Uploaded" : i === done ? "Next" : "Waiting"}</span>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-5" data-motion-trigger="">
          <button type="button" className={BTN} onClick={next}>
            {all ? "Start again" : "Upload next form"}
          </button>
        </div>
      </div>
    </Stage>
  )
}
