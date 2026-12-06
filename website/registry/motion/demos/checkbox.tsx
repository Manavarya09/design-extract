import * as React from "react"

import { MotionCheckbox, type MotionCheckboxProps } from "../checkbox"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const STEPS = [
  { id: "forms", name: "Forms filled in", line: "Sent by text on Monday." },
  { id: "xray", name: "X-rays on file", line: "Two, from the March visit." },
  { id: "room", name: "Room 2 is set up", line: "Check-up tray and bib." },
  { id: "call", name: "Reminder call made", line: "Asked for a call, not a text." },
]

export default function Demo({ play, thumb, ...feel }: Partial<MotionCheckboxProps> & { play?: number; thumb?: boolean }) {
  const [done, setDone] = React.useState<Record<string, boolean>>({ forms: false, xray: true, room: false, call: false })
  usePlay(play, () => setDone((d) => ({ ...d, forms: !d.forms })))
  const visit = VISITS[0]
  const count = STEPS.filter((s) => done[s.id]).length
  return (
    <Stage thumb={thumb} title="Before the first visit" hint="Tick a step off, then untick it: the tick draws after the box fills, and leaves faster than it came.">
      <div className="rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-center gap-3 border-b border-border p-4">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="text-sm text-muted-foreground">{visit.what}, {visit.time}, {visit.room}</p>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">{count} of {STEPS.length}</p>
        </div>
        <ul className="p-2">
          {STEPS.map((step, i) => (
            <li key={step.id}>
              <label {...(i === 0 ? { "data-motion-trigger": "" } : null)} className="flex cursor-pointer items-start gap-3 rounded-button p-2">
                <MotionCheckbox {...feel} className="mt-0.5" checked={done[step.id]} onChange={(event) => setDone((d) => ({ ...d, [step.id]: event.target.checked }))} />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{step.name}</span>
                  <span className="block text-sm text-muted-foreground">{step.line}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  )
}
