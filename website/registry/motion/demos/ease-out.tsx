import * as React from "react"

import { EaseOut, type EaseOutProps } from "../ease-out"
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

const STEPS = 8

export default function Demo({ play, thumb, ...feel }: Partial<EaseOutProps> & { play?: number; thumb?: boolean }) {
  const [sent, setSent] = React.useState(false)
  usePlay(play, () => setSent((s) => !s))
  const visit = VISITS[0]
  const duration = feel.duration ?? 200
  const dots = spacing(feel.easing ?? "cubic-bezier(0, 0, 0, 1)", STEPS)
  return (
    <Stage thumb={thumb} title="Send a reminder" hint="Press the button. The marker and the toast set off at full speed and slow to a stop.">
      {thumb ? null : (
        <div className="flex items-center gap-3 rounded-card border border-border bg-card p-4 text-card-foreground">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {visit.what}, {visit.time}
            </p>
          </div>
          <button type="button" data-motion-trigger="" className={`${BTN} min-w-32 shrink-0`} onClick={() => setSent((s) => !s)}>
            {sent ? "Undo" : "Send reminder"}
          </button>
        </div>
      )}
      <div className={thumb ? "" : "mt-8"}>
        <div className="flex items-baseline justify-between gap-4 text-xs text-muted-foreground">
          <span>Ease out, {duration}ms</span>
          <span>A dot every {Math.round(duration / STEPS)}ms</span>
        </div>
        <div aria-hidden="true" className="relative mt-2 h-10 overflow-hidden rounded-full border border-border bg-muted [container-type:inline-size]">
          {dots.map((p, i) => (
            <span key={i} className="absolute top-1/2 size-1 -translate-1/2 rounded-full bg-muted-foreground/60" style={{ left: `calc(19px + ${p.toFixed(4)} * (100% - 38px))` }} />
          ))}
          <EaseOut {...feel} show={sent} fade={false} axis="x" distance="calc(100% + 10px - 100cqw)" className="absolute top-[5px] right-[5px] size-7 rounded-full bg-primary" />
        </div>
      </div>
      <div className="mt-6 flex h-14 items-start justify-end">
        <EaseOut {...feel} show={sent}>
          <div aria-hidden="true" className="flex items-center gap-2.5 rounded-card border border-border bg-popover py-3 pr-4 pl-3.5 text-sm text-popover-foreground shadow-lg">
            <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8.5l3.2 3.2L13 4.8" />
            </svg>
            Reminder sent to {visit.name}
          </div>
        </EaseOut>
      </div>
      <p role="status" className="sr-only">
        {sent ? `Reminder sent to ${visit.name}` : ""}
      </p>
    </Stage>
  )
}
