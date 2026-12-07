import * as React from "react"

import { Spring, type SpringProps } from "../spring"
import { springAt, springRest } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage, VISITS } from "./_harbor"

const HOURS = ["09:00", "10:00", "11:00"]
// The marker's journey ends this far along the rail, so an overshoot has room to show.
const END = 0.84

export default function Demo({ play, thumb, ...feel }: Partial<SpringProps> & { play?: number; thumb?: boolean }) {
  const [moved, setMoved] = React.useState(false)
  usePlay(play, () => setMoved((m) => !m))
  const visit = VISITS[0]
  const spring = { stiffness: feel.stiffness ?? 439, damping: feel.damping ?? 35.6 }
  // Where the spring is at equal slices of time, until it rests.
  const rest = springRest(spring) * 1000
  const every = Math.max(20, Math.ceil(rest / 40 / 10) * 10)
  const dots = Array.from({ length: Math.floor(rest / every) + 1 }, (_, i) => springAt(spring, 0, 1, 0, (i * every) / 1000)[0])
  return (
    <Stage thumb={thumb} title="Move a visit" hint="Press the button twice, quickly. The visit turns round without stopping.">
      <div>
        <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
          <span>
            Spring, {spring.stiffness} and {spring.damping}
          </span>
          <span>A dot every {every}ms</span>
        </div>
        <div aria-hidden="true" className="relative mt-2 h-10 overflow-hidden rounded-full border border-border bg-muted [container-type:inline-size]">
          <span className="absolute inset-y-2 w-px bg-muted-foreground/60" style={{ left: `calc(19px + ${END} * (100% - 38px))` }} />
          {dots.map((p, i) => (
            <span key={i} className="absolute top-1/2 size-1 -translate-1/2 rounded-full bg-muted-foreground/60" style={{ left: `calc(19px + ${(p * END).toFixed(4)} * (100% - 38px))` }} />
          ))}
          <Spring {...feel} at={moved ? 1 : 0} distance={`calc((100cqw - 100% - 10px) * ${END})`} className="absolute top-[5px] left-[5px] size-7 rounded-full bg-primary" />
        </div>
      </div>
      <div className="relative mt-6 rounded-card border border-border bg-card text-card-foreground">
        {HOURS.map((hour, i) => (
          <div key={hour} className={`flex h-12 items-start px-3 pt-1.5 text-xs text-muted-foreground tabular-nums ${i ? "border-t border-border" : ""}`}>
            {hour}
          </div>
        ))}
        <Spring {...feel} at={moved ? 2 : 0} axis="y" distance={48} className="absolute top-1 right-2 left-16 flex h-10 items-center rounded-button bg-primary px-3 text-sm font-medium text-primary-foreground">
          <span className="truncate">
            {visit.name}, {visit.what.toLowerCase()}
          </span>
        </Spring>
      </div>
      {thumb ? null : (
        <div className="mt-5 flex items-center justify-between gap-4">
          <p role="status" className="min-w-0 text-sm text-muted-foreground">
            {visit.name} is at {moved ? "11:00" : "09:00"}.
          </p>
          <button type="button" data-motion-trigger="" className={`${BTN} min-w-36 shrink-0`} onClick={() => setMoved((m) => !m)}>
            {moved ? "Back to 09:00" : "Move to 11:00"}
          </button>
        </div>
      )}
    </Stage>
  )
}
