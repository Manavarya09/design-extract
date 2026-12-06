import * as React from "react"

import { BouncySpring, type BouncySpringProps } from "../bouncy-spring"
import { springAt, springRest, useSpring } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS } from "./_harbor"

// The marker's journey ends this far along the rail, so the overshoot has room to show.
const END = 0.8
const TRAVEL = `calc((100cqw - 100% - 10px) * ${END})`

export default function Demo({ play, thumb, ...feel }: Partial<BouncySpringProps> & { play?: number; thumb?: boolean }) {
  const [here, setHere] = React.useState(false)
  usePlay(play, () => setHere((h) => !h))
  const visit = VISITS[3]
  const spring = { stiffness: feel.stiffness ?? 439, damping: feel.damping ?? 29.3 }

  // The marker rides the same spring as the badge.
  const marker = React.useRef<HTMLSpanElement>(null)
  const handle = useSpring([0], spring, ([p]) => {
    if (marker.current) marker.current.style.translate = `calc(${TRAVEL} * ${p.toFixed(4)}) 0px`
  }, { name: "pop" })
  const before = React.useRef(here)
  React.useEffect(() => {
    if (before.current === here) return
    before.current = here
    handle.to([here ? 1 : 0])
  }, [here, handle])

  const rest = springRest(spring) * 1000
  const every = Math.max(20, Math.ceil(rest / 40 / 10) * 10)
  const dots = Array.from({ length: Math.floor(rest / every) + 1 }, (_, i) => springAt(spring, 0, 1, 0, (i * every) / 1000)[0])
  const past = Math.max(...dots, 1) - 1
  return (
    <Stage thumb={thumb} title="Check a patient in" hint="Press Check in. The badge pops a little past its size and settles: for small things only.">
      <div>
        <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
          <span>
            Spring, {spring.stiffness} and {spring.damping}
          </span>
          <span>Goes {Math.round(past * 100)}% past the line</span>
        </div>
        <div aria-hidden="true" className="relative mt-2 h-10 overflow-hidden rounded-full border border-border bg-muted [container-type:inline-size]">
          <span className="absolute inset-y-2 w-px bg-muted-foreground/60" style={{ left: `calc(19px + ${END} * (100% - 38px))` }} />
          {dots.map((p, i) => (
            <span key={i} className="absolute top-1/2 size-1 -translate-1/2 rounded-full bg-muted-foreground/60" style={{ left: `calc(19px + ${(p * END).toFixed(4)} * (100% - 38px))` }} />
          ))}
          <span ref={marker} className="absolute top-[5px] left-[5px] size-7 rounded-full bg-primary" />
        </div>
      </div>
      <div className="mt-6 flex items-center gap-3 rounded-card border border-border bg-card p-4 text-card-foreground">
        <Initials>{visit.initials}</Initials>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 text-sm font-medium">
            <span className="truncate">{visit.name}</span>
            <BouncySpring {...feel} show={here} className="shrink-0 items-center gap-1 rounded-full bg-primary py-0.5 pr-2 pl-1.5 text-xs font-medium text-primary-foreground">
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3.5 8.5l3 3 6-6.5" />
              </svg>
              Here
            </BouncySpring>
          </p>
          <p className="truncate text-sm text-muted-foreground">
            {visit.what}, {visit.time}
          </p>
        </div>
        {thumb ? null : (
          <button type="button" data-motion-trigger="" className={`${BTN} min-w-24 shrink-0`} onClick={() => setHere((h) => !h)}>
            {here ? "Undo" : "Check in"}
          </button>
        )}
      </div>
      <p role="status" className="sr-only">
        {here ? `${visit.name} is checked in.` : ""}
      </p>
    </Stage>
  )
}
