import * as React from "react"

import { cn } from "@/lib/utils"

import { PageDots, type PageDotsProps } from "../pagination-dots"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const Arrow = ({ back }: { back?: boolean }) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0">
    <path d={back ? "M10 3.5L5.5 8l4.5 4.5" : "M6 3.5L10.5 8 6 12.5"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export default function Demo({ play, thumb, ...feel }: Partial<PageDotsProps> & { play?: number; thumb?: boolean }) {
  const [page, setPage] = React.useState(0)
  usePlay(play, () => setPage((p) => (p === 0 ? 1 : p - 1)))
  const count = VISITS.length
  const visit = VISITS[page]
  return (
    <Stage thumb={thumb} title="Today, one visit at a time" hint="Press the arrows or a dot: the marker reaches for the next page and its tail follows. Press again before it lands.">
      <div className="rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-start gap-3 p-4" aria-live="polite">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="text-sm text-muted-foreground">{visit.what}, {visit.time}, {visit.room}</p>
            <p className="mt-3 min-h-10 text-sm">{visit.note}</p>
          </div>
        </div>
        <div className="flex items-center justify-between gap-4 border-t border-border p-3">
          <button type="button" aria-label="Earlier visit" className={cn(BTN_QUIET, "w-10 shrink-0 px-0")} onClick={() => setPage((p) => (p + count - 1) % count)}>
            <Arrow back />
          </button>
          <PageDots {...feel} count={count} value={page} onValueChange={setPage} label="Visits today" itemLabel={(i, of) => `Visit ${i + 1} of ${of}`} />
          <button type="button" data-motion-trigger="" aria-label="Later visit" className={cn(BTN_QUIET, "w-10 shrink-0 px-0")} onClick={() => setPage((p) => (p + 1) % count)}>
            <Arrow />
          </button>
        </div>
      </div>
    </Stage>
  )
}
