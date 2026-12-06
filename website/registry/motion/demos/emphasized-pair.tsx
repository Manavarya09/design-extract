import * as React from "react"

import { EmphasizedPair, type EmphasizedPairProps } from "../emphasized-pair"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const KEYWORDS: Record<string, number[]> = { linear: [0, 0, 1, 1], ease: [0.25, 0.1, 0.25, 1], "ease-in": [0.42, 0, 1, 1], "ease-out": [0, 0, 0.58, 1], "ease-in-out": [0.42, 0, 0.58, 1] }

// How far along a CSS curve is at each of `steps` equal slices of its time.
function spacing(easing: string, steps: number): number[] {
  const [x1, y1, x2, y2] = KEYWORDS[easing] ?? (easing.match(/-?[\d.]+/g) || []).map(Number).concat(0, 0, 1, 1).slice(0, 4)
  const at = (a: number, b: number, s: number) => 3 * a * s * (1 - s) ** 2 + 3 * b * s * s * (1 - s) + s ** 3
  return Array.from({ length: steps + 1 }, (_, i) => {
    let lo = 0
    let hi = 1
    for (let n = 0; n < 30; n++) {
      const mid = (lo + hi) / 2
      if (at(x1, x2, mid) < i / steps) lo = mid
      else hi = mid
    }
    return at(y1, y2, (lo + hi) / 2)
  })
}

const STEPS = 10

export default function Demo({ play, thumb, ...feel }: Partial<EmphasizedPairProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  usePlay(play, () => setOpen((o) => !o))
  const id = React.useId()
  const visit = VISITS[0]
  const duration = feel.duration ?? 450
  const exitDuration = feel.exitDuration ?? 200
  // Arriving, left to right, above the line; leaving, right to left, below it.
  const arriving = spacing(feel.easing ?? "cubic-bezier(0.05, 0.7, 0.1, 1)", STEPS)
  const leaving = spacing(feel.exitEasing ?? "cubic-bezier(0.3, 0, 0.8, 0.15)", STEPS).map((p) => 1 - p)
  return (
    <Stage thumb={thumb} title="Open a visit" hint="Press Open. The summary arrives with weight and takes its time settling; it leaves at once.">
      <div>
        <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
          <span>Top row: arrives in {duration}ms</span>
          <span>Bottom row: leaves in {exitDuration}ms</span>
        </div>
        <div aria-hidden="true" className="relative mt-2 h-10 overflow-hidden rounded-full border border-border bg-muted [container-type:inline-size]">
          {arriving.map((p, i) => (
            <span key={i} className="absolute top-[7px] size-1 -translate-x-1/2 rounded-full bg-muted-foreground/60" style={{ left: `calc(19px + ${p.toFixed(4)} * (100% - 38px))` }} />
          ))}
          {leaving.map((p, i) => (
            <span key={i} className="absolute bottom-[7px] size-1 -translate-x-1/2 rounded-full bg-muted-foreground/60" style={{ left: `calc(19px + ${p.toFixed(4)} * (100% - 38px))` }} />
          ))}
          <EmphasizedPair {...feel} show={open} fade={false} axis="x" distance="calc(100% + 22px - 100cqw)" className="absolute top-[11px] right-[11px] size-4 rounded-full bg-primary" />
        </div>
      </div>
      {thumb ? null : (
        <div className="mt-6 flex items-center gap-3 rounded-card border border-border bg-card p-4 text-card-foreground">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {visit.what}, {visit.time}
            </p>
          </div>
          <button type="button" data-motion-trigger="" aria-expanded={open} aria-controls={id} className={`${BTN} min-w-20 shrink-0`} onClick={() => setOpen((o) => !o)}>
            {open ? "Close" : "Open"}
          </button>
        </div>
      )}
      <div id={id} className={thumb ? "mt-5 h-44" : "mt-3 h-48"}>
        <EmphasizedPair {...feel} show={open}>
          <div className="rounded-card border border-border bg-popover p-5 text-popover-foreground shadow-lg">
            <p className="text-lg font-pack-heading">{visit.name}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {visit.what} at {visit.time} in {visit.room}
            </p>
            <p className="mt-3 text-sm leading-relaxed">{visit.note}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" className={BTN}>Check in</button>
              <button type="button" className={BTN_QUIET}>Move visit</button>
            </div>
          </div>
        </EmphasizedPair>
      </div>
    </Stage>
  )
}
