import * as React from "react"

import { CollapseOut, type CollapseOutProps } from "../collapse-out"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const REMINDERS = [
  { ...VISITS[1], line: "Filling, tomorrow 10:10" },
  { ...VISITS[2], line: "Hygienist, Friday 10:50" },
  { ...VISITS[3], line: "Consultation, Monday 11:30" },
]

export default function Demo({ play, thumb, ...feel }: Partial<CollapseOutProps> & { play?: number; thumb?: boolean }) {
  const [gone, setGone] = React.useState<string[]>([])
  const first = REMINDERS[0].id
  usePlay(play, () => setGone((g) => (g.includes(first) ? g.filter((id) => id !== first) : [...g, first])))
  const left = REMINDERS.filter((r) => !gone.includes(r.id))
  const items = left.map((r) => ({
    id: r.id,
    content: (
      <div className="flex items-center gap-3 rounded-card border border-border bg-card p-3.5 text-card-foreground">
        <Initials>{r.initials}</Initials>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{r.name}</p>
          <p className="truncate text-sm text-muted-foreground">{r.line}</p>
        </div>
        <button type="button" aria-label={`Dismiss the reminder for ${r.name}`} className={`${BTN_QUIET} h-9 px-3`} onClick={() => setGone((g) => [...g, r.id])}>
          Dismiss
        </button>
      </div>
    ),
  }))
  const footer = (
    <div className="flex min-h-9 items-center justify-between gap-3 px-1 pt-1">
      <p role="status" className="text-sm text-muted-foreground">
        {left.length === 1 ? "1 reminder to send" : `${left.length} reminders to send`}
        {gone.length ? `, ${gone.length} dismissed` : ""}
      </p>
      {gone.length ? (
        <button type="button" className={`${BTN_QUIET} h-9 px-3`} onClick={() => setGone((g) => g.slice(0, -1))}>
          Undo
        </button>
      ) : null}
    </div>
  )
  return (
    <Stage thumb={thumb} title="Reminders to send" hint="Dismiss a reminder. Press Undo while the gap is still closing." zoom={1.4}>
      <div data-motion-trigger="" className="min-h-[17rem]">
        <CollapseOut {...feel} items={items} footer={footer} label="Reminders to send" />
      </div>
    </Stage>
  )
}
