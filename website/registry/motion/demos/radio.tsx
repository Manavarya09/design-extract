import * as React from "react"

import { MotionRadio, type MotionRadioProps } from "../radio"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const WAYS = [
  { id: "text", name: "Text message", line: "The day before, at 10:00." },
  { id: "call", name: "Phone call", line: "From the front desk, the afternoon before." },
  { id: "email", name: "Email", line: "With a link to move the visit." },
  { id: "none", name: "No reminder", line: "Nothing is sent." },
]

export default function Demo({ play, thumb, ...feel }: Partial<MotionRadioProps> & { play?: number; thumb?: boolean }) {
  const uid = React.useId()
  const [way, setWay] = React.useState("text")
  usePlay(play, () => setWay((w) => (w === "text" ? "call" : "text")))
  const visit = VISITS[1]
  return (
    <Stage thumb={thumb} title="How to remind someone" hint="Choose another way, by pointer or with the arrow keys: one dot grows in as the last one shrinks away.">
      <fieldset className="min-w-0 rounded-card border border-border bg-card text-card-foreground">
        <legend className="sr-only">Reminder for {visit.name}</legend>
        <div className="flex items-center gap-3 border-b border-border p-4">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="text-sm text-muted-foreground">{visit.what}, {visit.time}, {visit.room}</p>
          </div>
        </div>
        <div data-motion-trigger="" className="p-2">
          {WAYS.map((item) => (
            <label key={item.id} className="flex cursor-pointer items-start gap-3 rounded-button p-2">
              <MotionRadio {...feel} className="mt-0.5" name={`${uid}-way`} value={item.id} checked={way === item.id} onChange={() => setWay(item.id)} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{item.name}</span>
                <span className="block text-sm text-muted-foreground">{item.line}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    </Stage>
  )
}
