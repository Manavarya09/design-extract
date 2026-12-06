import * as React from "react"

import { TabSwap, type TabSwapProps } from "../tab-content"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const Rows = ({ rows }: { rows: [string, string][] }) => (
  <ul className="divide-y divide-border px-4 text-sm">
    {rows.map(([what, when]) => (
      <li key={what} className="flex items-baseline justify-between gap-4 py-3">
        <span className="min-w-0 truncate">{what}</span>
        <span className="shrink-0 text-muted-foreground tabular-nums">{when}</span>
      </li>
    ))}
  </ul>
)

const TABS = [
  { id: "visits", label: "Visits", content: <Rows rows={[["Check-up, Room 2", "Today, 09:40"], ["Hygienist, Room 3", "14 Jan"], ["X-ray review, Room 1", "2 Mar"]]} /> },
  { id: "notes", label: "Notes", content: <Rows rows={[["Asked for a morning slot", "Today"], ["Prefers a call to a text", "3 Dec"], ["First visit since March", "3 Dec"]]} /> },
  { id: "reminders", label: "Reminders", content: <Rows rows={[["Text, the day before", "Sent"], ["Call, two hours before", "07:40"], ["Follow-up in six months", "June"]]} /> },
]

export default function Demo({ play, thumb, ...feel }: Partial<TabSwapProps> & { play?: number; thumb?: boolean }) {
  const [tab, setTab] = React.useState("visits")
  // Play goes to the far tab and back, so both directions are seen.
  usePlay(play, () => setTab((t) => (t === "visits" ? "reminders" : "visits")))
  const visit = VISITS[0]
  return (
    <Stage thumb={thumb} title="One patient, three tabs" hint="Choose a tab, or use the arrow keys: the new panel comes from the side you moved toward.">
      <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-center gap-3 p-4">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="text-sm text-muted-foreground">Patient since 2019</p>
          </div>
        </div>
        <div data-motion-trigger="">
          <TabSwap {...feel} tabs={TABS} value={tab} onValueChange={setTab} label="Patient record" className="[&>[role=tablist]]:px-2" />
        </div>
      </div>
    </Stage>
  )
}
