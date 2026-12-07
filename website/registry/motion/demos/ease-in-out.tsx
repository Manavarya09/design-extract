import * as React from "react"

import { EaseInOut, type EaseInOutProps } from "../ease-in-out"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS } from "./_harbor"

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
const COLUMN = "rounded-card border border-border bg-card p-2 text-card-foreground"
const SLOT = "h-14 rounded-button border border-dashed border-border"

export default function Demo({ play, thumb, ...feel }: Partial<EaseInOutProps> & { play?: number; thumb?: boolean }) {
  const [called, setCalled] = React.useState(false)
  usePlay(play, () => setCalled((c) => !c))
  const visit = VISITS[0]
  const duration = feel.duration ?? 300
  const dots = spacing(feel.easing ?? "cubic-bezier(0.2, 0, 0, 1)", STEPS)
  return (
    <Stage thumb={thumb} title="Call a patient in" hint="Press the button. The card eases away, crosses, and eases into its new column.">
      <div>
        <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
          <span>Ease in-out, {duration}ms</span>
          <span>A dot every {Math.round(duration / STEPS)}ms</span>
        </div>
        <div aria-hidden="true" className="relative mt-2 h-10 overflow-hidden rounded-full border border-border bg-muted [container-type:inline-size]">
          {dots.map((p, i) => (
            <span key={i} className="absolute top-1/2 size-1 -translate-1/2 rounded-full bg-muted-foreground/60" style={{ left: `calc(19px + ${p.toFixed(4)} * (100% - 38px))` }} />
          ))}
          <EaseInOut {...feel} at={called ? 1 : 0} distance="calc(100cqw - 100% - 10px)" className="absolute top-[5px] left-[5px] size-7 rounded-full bg-primary" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className={COLUMN}>
          <p className="px-1.5 pt-1 pb-2 text-xs font-medium text-muted-foreground">Waiting</p>
          <div className={SLOT}>
            {/* One column across: the card's own width, the two paddings and borders, and the gap. */}
            <EaseInOut {...feel} at={called ? 1 : 0} distance="calc(100% + 30px)" className="relative z-10 -m-px flex h-14 items-center gap-2.5 rounded-button border border-border bg-background px-2.5 shadow-sm">
              <Initials className="size-8">{visit.initials}</Initials>
              <span className="min-w-0">
                <span className="block truncate text-sm font-medium">{visit.name}</span>
                <span className="block truncate text-xs text-muted-foreground">
                  {visit.what}, {visit.time}
                </span>
              </span>
            </EaseInOut>
          </div>
        </div>
        <div className={COLUMN}>
          <p className="px-1.5 pt-1 pb-2 text-xs font-medium text-muted-foreground">Room 2</p>
          <div className={SLOT} />
        </div>
      </div>
      {thumb ? null : (
        <div className="mt-5 flex items-center justify-between gap-4">
          <p role="status" className="min-w-0 text-sm text-muted-foreground">
            {called ? `${visit.name} is in Room 2.` : `${visit.name} is waiting.`}
          </p>
          <button type="button" data-motion-trigger="" className={`${BTN} min-w-32 shrink-0`} onClick={() => setCalled((c) => !c)}>
            {called ? "Send back" : "Call in"}
          </button>
        </div>
      )}
    </Stage>
  )
}
