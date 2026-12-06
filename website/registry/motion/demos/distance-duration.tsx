import * as React from "react"

import { DistanceDuration, distanceDuration, type DistanceDurationProps } from "../distance-duration"
import { usePlay } from "../../preview/motion-host"
import { Stage, VISITS } from "./_harbor"

const HOURS = ["09:00", "10:00", "11:00", "12:00", "13:00"]
const LAST = HOURS.length - 1

export default function Demo({ play, thumb, ...feel }: Partial<DistanceDurationProps> & { play?: number; thumb?: boolean }) {
  const [hour, setHour] = React.useState(0)
  // Play goes to the far end and back, so the longest move is the one seen.
  usePlay(play, () => setHour((h) => (h === 0 ? LAST : 0)))
  const visit = VISITS[0]

  // One hour on the rail, in pixels: the columns are measured, not assumed.
  const rail = React.useRef<HTMLDivElement>(null)
  const [step, setStep] = React.useState(112)
  React.useEffect(() => {
    const el = rail.current
    if (!el || typeof ResizeObserver === "undefined") return
    const measure = () => setStep(el.clientWidth / HOURS.length)
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [])

  const time = (to: number) => distanceDuration((to - hour) * step, feel)
  return (
    <Stage thumb={thumb} title="Move a visit along the day" hint="Choose a near hour, then a far one. Further takes longer, but not in proportion.">
      <div className="rounded-card border border-border bg-card p-3 text-card-foreground">
        <div ref={rail} className="relative h-12 rounded-button border border-border bg-background">
          <div aria-hidden="true" className="absolute inset-0 grid grid-cols-5">
            {HOURS.map((h, i) => (
              <span key={h} className={i ? "border-l border-border" : ""} />
            ))}
          </div>
          <DistanceDuration {...feel} at={hour} distance={step} className="absolute inset-y-1 left-1 flex w-[calc(20%-0.5rem)] items-center justify-center rounded-button bg-primary px-2 text-sm font-medium text-primary-foreground">
            <span className="truncate">{thumb ? visit.initials : visit.name.split(" ")[0]}</span>
          </DistanceDuration>
        </div>
        <div role="group" aria-label={`Move ${visit.name}'s visit to`} className="mt-2 grid grid-cols-5">
          {HOURS.map((h, i) => (
            <button
              key={h}
              type="button"
              aria-pressed={i === hour}
              {...(i === LAST ? { "data-motion-trigger": "" } : null)}
              onClick={() => setHour(i)}
              className="flex cursor-pointer flex-col items-center gap-0.5 rounded-button py-1.5 text-sm font-medium tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
            >
              {h}
              <span className="text-xs font-normal text-muted-foreground">{i === hour ? "here" : `${time(i)}ms`}</span>
            </button>
          ))}
        </div>
      </div>
      {thumb ? null : (
        <p role="status" className="mt-5 text-sm text-muted-foreground">
          {visit.name} is at {HOURS[hour]}. One hour away is {Math.round(step)}px and takes {distanceDuration(step, feel)}ms; four hours away is {Math.round(step * 4)}px and takes {distanceDuration(step * 4, feel)}ms.
        </p>
      )}
    </Stage>
  )
}
