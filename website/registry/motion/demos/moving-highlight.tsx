import * as React from "react"

import { MovingHighlight, type MovingHighlightProps } from "../moving-highlight"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Stage } from "./_harbor"

const SECTIONS = [
  { id: "diary", label: "Diary", detail: "6", line: "6 visits today, the first at 09:40." },
  { id: "patients", label: "Patients", detail: "1,204", line: "1,204 patients on the books. 3 joined this week." },
  { id: "waiting", label: "Waiting list", detail: "14", line: "14 people are waiting for an earlier time." },
  { id: "reminders", label: "Reminders", detail: "3", line: "3 reminders go out at 16:00 today." },
  { id: "rooms", label: "Rooms", detail: "3", line: "Rooms 1 to 3 are open. Room 2 is free until 09:40." },
  { id: "clinicians", label: "Clinicians", detail: "5", line: "5 clinicians are in today. Two start at noon." },
]

export default function Demo({ play, thumb, ...feel }: Partial<MovingHighlightProps> & { play?: number; thumb?: boolean }) {
  const [page, setPage] = React.useState("diary")
  const [lit, setLit] = React.useState<number | null>(null)
  const stops = React.useRef<(() => void)[]>([])
  const clear = () => {
    for (const stop of stops.current) stop()
    stops.current = []
  }
  React.useEffect(() => clear, [])
  // Play is a pointer crossing the list: in at the top, down four rows, back up two, and away.
  usePlay(play, () => {
    clear()
    if (lit !== null) return setLit(null)
    setLit(0)
    stops.current = [after(420, () => setLit(4)), after(1000, () => setLit(2)), after(1700, () => setLit(null))]
  })
  const section = SECTIONS.find((s) => s.id === page) || SECTIONS[0]
  return (
    <Stage thumb={thumb} title="Find your way round" hint="Run the pointer down the list, then off it. Tab through it too." zoom={1.5} className={thumb ? "w-64" : undefined}>
      <div className="grid gap-4 sm:grid-cols-[15rem_1fr]">
        <div data-motion-trigger="" className="rounded-card border border-border bg-card p-2 text-card-foreground">
          <MovingHighlight {...feel} items={SECTIONS} value={page} onValueChange={setPage} highlighted={lit} label="Harbor" />
        </div>
        {thumb ? null : (
          <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
            <p className="text-sm font-medium">{section.label}</p>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{section.line}</p>
          </div>
        )}
      </div>
    </Stage>
  )
}
