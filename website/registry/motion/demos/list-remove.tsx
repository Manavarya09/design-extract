import * as React from "react"

import { ListRemove, type ListRemoveProps } from "../list-remove"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const WAITING = [
  { ...VISITS[5], line: "Check-up, any morning" },
  { ...VISITS[3], line: "Consultation, before Friday" },
  { ...VISITS[4], line: "X-ray review, any time" },
  { ...VISITS[0], line: "Check-up, after 15:00" },
]

export default function Demo({ play, thumb, ...feel }: Partial<ListRemoveProps> & { play?: number; thumb?: boolean }) {
  const [gone, setGone] = React.useState<string[]>([])
  const people = WAITING
  const first = people[0].id
  usePlay(play, () => setGone((g) => (g.includes(first) ? g.filter((id) => id !== first) : [...g, first])))
  const left = people.filter((p) => !gone.includes(p.id))
  const items = left.map((p) => ({
    id: p.id,
    content: (
      <div className="flex items-center gap-3 rounded-card border border-border bg-card py-3 pr-3 pl-3.5 text-card-foreground">
        <Initials>{p.initials}</Initials>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{p.name}</p>
          <p className="truncate text-sm text-muted-foreground">{p.line}</p>
        </div>
        <button
          type="button"
          aria-label={`Take ${p.name} off the waiting list`}
          onClick={() => setGone((g) => [...g, p.id])}
          className="grid size-9 shrink-0 cursor-pointer place-items-center rounded-button text-muted-foreground hover:bg-accent hover:text-accent-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
            <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    ),
  }))
  return (
    <Stage thumb={thumb} title="Waiting list" hint="Take somebody off the list. Press Undo while the gap is still closing." zoom={1.4}>
      <div data-motion-trigger="" className={thumb ? "min-h-[22rem]" : "min-h-[23rem]"}>
        <div className="mb-3 flex min-h-10 items-center justify-between gap-3">
          <p role="status" className="text-sm text-muted-foreground">
            {left.length === 1 ? "1 person waiting" : `${left.length} people waiting`}
          </p>
          {gone.length ? (
            <button type="button" className={BTN_QUIET} onClick={() => setGone((g) => g.slice(0, -1))}>
              Undo
            </button>
          ) : null}
        </div>
        <ListRemove {...feel} items={items} label="Waiting list" />
      </div>
    </Stage>
  )
}
