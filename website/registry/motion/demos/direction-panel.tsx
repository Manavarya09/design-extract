import * as React from "react"

import { cn } from "@/lib/utils"

import { DirectionPanel, type DirectionPanelProps } from "../direction-panel"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const DAYS = ["Tuesday 10 June", "Wednesday 11 June", "Thursday 12 June", "Friday 13 June", "Saturday 14 June"]
// Three visits a day, taken in turn from the same people.
const visitsOn = (day: number) => [0, 1, 2].map((n) => VISITS[(day * 2 + n) % VISITS.length])
const ARROW = "grid size-9 cursor-pointer place-items-center rounded-button border border-input bg-background text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring aria-disabled:cursor-default aria-disabled:opacity-40"

export default function Demo({ play, thumb, ...feel }: Partial<DirectionPanelProps> & { play?: number; thumb?: boolean }) {
  const [day, setDay] = React.useState(2)
  usePlay(play, () => setDay((d) => (d === 2 ? 3 : 2)))
  const go = (by: number) => setDay((d) => Math.min(Math.max(d + by, 0), DAYS.length - 1))
  return (
    <Stage thumb={thumb} title="The diary" hint="Go to the next day or the day before: the visits arrive from that side." zoom={1.3}>
      <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-center gap-3 border-b border-border p-3.5">
          <p aria-live="polite" className="min-w-0 flex-1 truncate text-sm font-medium">
            {DAYS[day]}
          </p>
          <div data-motion-trigger="" className="flex gap-2">
            <button type="button" aria-label="The day before" aria-disabled={day === 0} onClick={() => go(-1)} className={ARROW}>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                <path d="M10 4L6 8l4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
            <button type="button" aria-label="The next day" aria-disabled={day === DAYS.length - 1} onClick={() => go(1)} className={ARROW}>
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
        </div>
        <DirectionPanel {...feel} index={day} role="group" aria-label={`Visits on ${DAYS[day]}`}>
          <ul {...(day === 3 ? { "data-motion-track": "" } : null)} className={cn("divide-y divide-border")}>
            {visitsOn(day).map((v, n) => (
              <li key={v.id} className="flex items-center gap-3 p-3.5">
                <Initials>{v.initials}</Initials>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{v.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {v.what}, {v.room}
                  </span>
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">{["09:40", "11:30", "14:00"][n]}</span>
              </li>
            ))}
          </ul>
        </DirectionPanel>
      </div>
    </Stage>
  )
}
