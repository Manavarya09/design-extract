import * as React from "react"

import { NavMarker, type NavMarkerProps } from "../nav-marker"
import { usePlay } from "../../preview/motion-host"
import { Stage, VISITS } from "./_harbor"

const PAGES = [
  { id: "today", label: "Today", note: "6", line: "6 visits, the first at 09:40." },
  { id: "diary", label: "Diary", line: "31 visits this week. Thursday is full." },
  { id: "patients", label: "Patients", note: "412", line: "412 people, 9 new this month." },
  { id: "waiting", label: "Waiting list", note: "14", line: "14 people want an earlier time." },
  { id: "reminders", label: "Reminders", line: "Texts go out the day before, at 10:00." },
  { id: "rooms", label: "Rooms", line: "Three rooms. Room 2 is free until 09:40." },
]
const FAR = "waiting"

export default function Demo({ play, thumb, ...feel }: Partial<NavMarkerProps> & { play?: number; thumb?: boolean }) {
  const [page, setPage] = React.useState("today")
  // Play goes three rows down and back, so the marker has a distance to cover.
  usePlay(play, () => setPage((p) => (p === "today" ? FAR : "today")))
  const now = PAGES.find((p) => p.id === page) ?? PAGES[0]
  return (
    <Stage thumb={thumb} title="Around the clinic" hint="Go to another page. Then go to a third before the marker has arrived: it turns without stopping.">
      <div className="flex overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <NavMarker
          {...feel}
          items={PAGES}
          value={page}
          label="Harbor"
          className="w-40 shrink-0 border-r border-border p-2 sm:w-48"
          itemProps={(item) => (item.id === FAR ? ({ "data-motion-trigger": "" } as React.ComponentProps<"a">) : undefined)}
          onValueChange={(id, event) => {
            // The demo has one page: stay on it.
            event.preventDefault()
            setPage(id)
          }}
        />
        <div className="min-w-0 flex-1 p-4">
          <p className="text-sm font-medium">{now.label}</p>
          <p className="mt-1 text-sm text-muted-foreground">{now.line}</p>
          <ul className="mt-4 hidden divide-y divide-border border-t border-border text-sm sm:block">
            {VISITS.slice(0, 3).map((v) => (
              <li key={v.id} className="flex items-baseline justify-between gap-4 py-2.5">
                <span className="min-w-0 truncate">{v.name}</span>
                <span className="text-muted-foreground tabular-nums">{v.time}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Stage>
  )
}
