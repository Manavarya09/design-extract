import * as React from "react"

import { cn } from "@/lib/utils"

import { TopLoadingBar, type TopLoadingBarProps } from "../top-loading-bar"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Stage, VISITS } from "./_harbor"

const PAGES = [
  { name: "Diary", line: "6 visits today, the first at 09:40.", rows: VISITS.slice(0, 3).map((v) => [v.name, v.time]) },
  { name: "Patients", line: "214 patients. 3 joined this week.", rows: VISITS.slice(3, 6).map((v) => [v.name, "New"]) },
  { name: "Waiting list", line: "14 people are waiting for an earlier time.", rows: [VISITS[5], VISITS[2], VISITS[0]].map((v) => [v.name, v.what]) },
]

export default function Demo({ play, thumb, ...feel }: Partial<TopLoadingBarProps> & { play?: number; thumb?: boolean }) {
  const [page, setPage] = React.useState(0)
  const [going, setGoing] = React.useState<number | null>(null)
  const cancel = React.useRef<(() => void) | null>(null)

  const arrive = (to: number) => {
    cancel.current?.()
    cancel.current = null
    setPage(to)
    setGoing(null)
  }
  const go = (to: number) => {
    cancel.current?.()
    setGoing(to)
    // The next page takes a while to come back from the server.
    cancel.current = after(1800, () => arrive(to))
  }
  React.useEffect(() => () => cancel.current?.(), [])
  usePlay(play, () => (going === null ? go((page + 1) % PAGES.length) : arrive(going)))
  const shown = PAGES[page]

  return (
    <Stage thumb={thumb} title="Going to another page" hint="Choose a page. The bar runs to a third, creeps while the page loads, then finishes and fades.">
      <div className="relative overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <TopLoadingBar {...feel} loading={going !== null} label={going === null ? undefined : `Loading ${PAGES[going].name}`} />
        <nav aria-label="Harbor" data-motion-trigger="" className="flex gap-1 border-b border-border px-3 py-2">
          {PAGES.map((p, i) => (
            <button
              key={p.name}
              type="button"
              aria-current={i === page ? "page" : undefined}
              onClick={() => go(i)}
              className={cn(
                "h-9 cursor-pointer rounded-button px-3 text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                i === page ? "bg-foreground/10 text-foreground" : "text-muted-foreground"
              )}
            >
              {p.name}
            </button>
          ))}
        </nav>
        <div aria-busy={going !== null} className="p-5">
          <p className="text-lg font-pack-heading">{shown.name}</p>
          <p className="mt-1 text-sm text-muted-foreground">{shown.line}</p>
          <ul className="mt-4 divide-y divide-border border-t border-border text-sm">
            {shown.rows.map(([name, detail]) => (
              <li key={name} className="flex items-baseline justify-between gap-4 py-2.5">
                <span className="truncate">{name}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">{detail}</span>
              </li>
            ))}
          </ul>
        </div>
        <p role="status" className="sr-only">
          {going === null ? `${shown.name} is showing` : `Loading ${PAGES[going].name}`}
        </p>
      </div>
    </Stage>
  )
}
