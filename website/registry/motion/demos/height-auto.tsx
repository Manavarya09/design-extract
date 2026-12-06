import * as React from "react"

import { HeightAuto, type HeightAutoProps } from "../height-auto"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const FACTS: [string, string][] = [
  ["Last visit", "14 March, check-up"],
  ["Clinician", "Dr Lindqvist"],
  ["Reminder", "Text, the day before"],
]

export default function Demo({ play, thumb, ...feel }: Partial<HeightAutoProps> & { play?: number; thumb?: boolean }) {
  const [full, setFull] = React.useState(false)
  usePlay(play, () => setFull((f) => !f))
  const visit = VISITS[0]
  const next = VISITS[1]
  return (
    <Stage thumb={thumb} title="Next in Room 2" hint="Ask for the full summary, then the short one: the card fits itself to what it holds." zoom={1.3}>
      <div className="min-h-[25rem]">
        <HeightAuto
          {...feel}
          contentKey={full ? "full" : "short"}
          header={
            <div className="flex items-center gap-3 p-4">
              <Initials>{visit.initials}</Initials>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{visit.name}</p>
                <p className="truncate text-sm text-muted-foreground">
                  {visit.time}, {visit.what}
                </p>
              </div>
              <button type="button" data-motion-trigger="" aria-expanded={full} onClick={() => setFull((f) => !f)} className={`${BTN_QUIET} min-w-[8.5rem]`}>
                {full ? "Short summary" : "Full summary"}
              </button>
            </div>
          }
          footer={
            <div className="flex flex-wrap gap-2 border-t border-border p-4">
              <button type="button" className={BTN}>Check in</button>
              <button type="button" className={BTN_QUIET}>Move visit</button>
            </div>
          }
        >
          {full ? (
            <div className="px-4 pb-4 text-sm">
              <p className="leading-relaxed text-muted-foreground">
                {visit.note} She had a filling replaced last spring and has had no trouble with it since. Allow a few minutes at the end to book the hygienist.
              </p>
              <dl className="mt-4 divide-y divide-border border-t border-border">
                {FACTS.map(([what, value]) => (
                  <div key={what} className="flex items-baseline justify-between gap-4 py-2.5">
                    <dt className="text-muted-foreground">{what}</dt>
                    <dd className="min-w-0 truncate text-right">{value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : (
            <p className="px-4 pb-4 text-sm leading-relaxed text-muted-foreground">{visit.note}</p>
          )}
        </HeightAuto>
        <div className="mt-3 flex items-center gap-3 rounded-card border border-border p-4 text-sm">
          <Initials>{next.initials}</Initials>
          <span className="min-w-0 flex-1 truncate">
            <span className="font-medium">{next.name}</span> <span className="text-muted-foreground">is next, at {next.time}</span>
          </span>
        </div>
      </div>
    </Stage>
  )
}
