import * as React from "react"

import { SegmentedPill, type SegmentedPillProps } from "../segmented-pill"
import { usePlay } from "../../preview/motion-host"
import { Stage, VISITS } from "./_harbor"

const VIEWS = ["Day", "Week", "Month", "Waiting list"]
const LINES = [
  "6 visits today, the first at 09:40.",
  "31 visits this week. Thursday is full.",
  "118 visits booked in December.",
  "14 people are waiting for an earlier time.",
]

export default function Demo({ play, thumb, ...feel }: Partial<SegmentedPillProps> & { play?: number; thumb?: boolean }) {
  const [view, setView] = React.useState(0)
  // Play jumps to the far end and back, so the thumb has a distance to cover.
  usePlay(play, () => setView((v) => (v === 0 ? VIEWS.length - 1 : 0)))
  return (
    <Stage thumb={thumb} title="The diary, four ways" hint="Choose a view. Then choose another before the thumb has arrived: it turns without stopping." zoom={1.7}>
      <div data-motion-trigger="">
        <SegmentedPill {...feel} options={VIEWS} value={view} onValueChange={setView} label="Diary view" />
      </div>
      {thumb ? null : (
        <div className="mt-5 rounded-card border border-border bg-card p-5 text-card-foreground">
          <p className="text-sm font-medium">{LINES[view]}</p>
          <ul className="mt-4 divide-y divide-border border-t border-border text-sm">
            {VISITS.slice(0, 3).map((v) => (
              <li key={v.id} className="flex items-baseline justify-between gap-4 py-2.5">
                <span>{v.name}</span>
                <span className="text-muted-foreground tabular-nums">{v.time}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Stage>
  )
}
