import * as React from "react"

import { cn } from "@/lib/utils"

import { GridToList, type GridToListProps } from "../grid-to-list"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

type View = "grid" | "list"
const VIEWS: { id: View; label: string; icon: string }[] = [
  { id: "grid", label: "Grid", icon: "M2.5 2.5h4.5v4.5h-4.5zM9 2.5h4.5v4.5H9zM2.5 9h4.5v4.5h-4.5zM9 9h4.5v4.5H9z" },
  { id: "list", label: "List", icon: "M2.5 4h11M2.5 8h11M2.5 12h11" },
]

export default function Demo({ play, thumb, ...feel }: Partial<GridToListProps> & { play?: number; thumb?: boolean }) {
  const [view, setView] = React.useState<View>("grid")
  usePlay(play, () => setView((v) => (v === "grid" ? "list" : "grid")))
  const buttons = React.useRef<(HTMLButtonElement | null)[]>([])
  const visits = VISITS.slice(0, thumb ? 4 : 6)
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (!["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"].includes(event.key)) return
    event.preventDefault()
    const next = view === "grid" ? 1 : 0
    buttons.current[next]?.focus({ preventScroll: true })
    setView(VIEWS[next].id)
  }
  return (
    <Stage thumb={thumb} title="This morning" hint="Switch between grid and list. Switch back before the items have landed." zoom={1.25}>
      <div className={thumb ? "min-h-[21rem]" : "min-h-[31rem]"}>
        <div className="mb-3 flex items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{visits.length} visits before lunch</p>
          <div data-motion-trigger="" role="radiogroup" aria-label="View" onKeyDown={onKeyDown} className="inline-flex rounded-button border border-border bg-muted p-1">
            {VIEWS.map((v, i) => {
              const on = v.id === view
              return (
                <button
                  key={v.id}
                  ref={(el) => {
                    buttons.current[i] = el
                  }}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  tabIndex={on ? 0 : -1}
                  onClick={() => setView(v.id)}
                  className={cn(
                    "inline-flex h-8 cursor-pointer items-center gap-2 rounded-[calc(var(--button-radius,calc(var(--radius)-2px))-2px)] px-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
                    on ? "bg-background text-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                    <path d={v.icon} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                  {v.label}
                </button>
              )
            })}
          </div>
        </div>
        <GridToList {...feel} view={view}>
          {visits.map((v, i) => (
            <div
              key={v.id}
              {...(i === 1 ? { "data-motion-track": "" } : null)}
              className={cn("grid items-center gap-x-3 gap-y-2.5 p-3.5", view === "grid" ? "grid-cols-[1fr_auto]" : "grid-cols-[auto_1fr_auto]")}
            >
              <span data-flip-part="lead" className="justify-self-start">
                <Initials>{v.initials}</Initials>
              </span>
              <span data-flip-part="words" className={cn("min-w-0", view === "grid" && "order-last col-span-2")}>
                <span className="block truncate text-sm font-medium">{v.name}</span>
                <span className="block truncate text-sm text-muted-foreground">
                  {v.what}, {v.room}
                </span>
              </span>
              <span data-flip-part="time" className="text-sm text-muted-foreground tabular-nums">
                {v.time}
              </span>
            </div>
          ))}
        </GridToList>
      </div>
    </Stage>
  )
}
