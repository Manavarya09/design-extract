import * as React from "react"

import { Lightbox, type LightboxProps } from "../lightbox"
import { usePlay } from "../../preview/motion-host"
import { Stage } from "./_harbor"

const DAYS = [
  { day: "Mon", visits: 5 },
  { day: "Tue", visits: 4 },
  { day: "Wed", visits: 6 },
  { day: "Thu", visits: 8 },
  { day: "Fri", visits: 5 },
  { day: "Sat", visits: 3 },
]

// A bar chart of the week, drawn to fill whatever box it is given (16 by 10).
function WeekChart() {
  return (
    <svg viewBox="0 0 160 100" role="img" aria-label="Bar chart: visits on each day this week" className="block aspect-[16/10] w-full">
      {[20, 40, 60].map((y) => (
        <path key={y} d={`M12 ${y}H148`} className="stroke-border" strokeWidth="0.5" fill="none" />
      ))}
      {DAYS.map((d, i) => {
        const h = d.visits * 8
        return <rect key={d.day} x={18 + i * 22} y={80 - h} width="14" height={h} rx="2" className={d.visits === 8 ? "fill-primary" : "fill-muted-foreground"} />
      })}
      <path d="M12 80H148" className="stroke-muted-foreground" strokeWidth="0.75" fill="none" />
      {DAYS.map((d, i) => (
        <text key={d.day} x={25 + i * 22} y="91" textAnchor="middle" fontSize="5.5" className="fill-muted-foreground">
          {d.day}
        </text>
      ))}
    </svg>
  )
}

export default function Demo({ play, thumb, ...feel }: Partial<LightboxProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  usePlay(play, () => setOpen((o) => !o))
  return (
    <Stage thumb={thumb} title="The week at a glance" hint="Press the small chart: it travels to the middle of the screen and grows. Press Escape while it is still on its way.">
      <div className="flex items-center gap-4 rounded-card border border-border bg-card p-4 text-card-foreground">
        <div data-motion-trigger="" className="shrink-0">
          <Lightbox {...feel} open={open} onOpenChange={setOpen} label="Visits this week" caption="31 booked. Thursday is full; Saturday closes at one." className="w-32 sm:w-40">
            <WeekChart />
          </Lightbox>
        </div>
        <div className="min-w-0">
          <p className="text-sm font-medium">Visits this week</p>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">31 booked. Thursday is full.</p>
        </div>
      </div>
    </Stage>
  )
}
