import * as React from "react"

import { cn } from "@/lib/utils"

import { LayoutShift, type LayoutShiftProps } from "../layout-shift"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const FILTERS = [
  { id: "mornings", label: "Mornings", count: 6 },
  { id: "room", label: "Room 2", count: 4 },
  { id: "new", label: "New patients", count: 3 },
  { id: "hygienist", label: "Hygienist", count: 5 },
  { id: "follow", label: "Follow-ups", count: 2 },
  { id: "text", label: "Text reminders", count: 8 },
]

export default function Demo({ play, thumb, ...feel }: Partial<LayoutShiftProps> & { play?: number; thumb?: boolean }) {
  const [on, setOn] = React.useState<string[]>([])
  const toggle = (id: string) => setOn((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]))
  usePlay(play, () => toggle(FILTERS[0].id))
  const people = VISITS.slice(3, thumb ? 5 : 6)
  return (
    <Stage thumb={thumb} title="Waiting list" hint="Choose a filter: it grows, and everything after it glides to its new place." zoom={1.3}>
      <LayoutShift {...feel} className="min-h-[19rem]">
        <div data-motion-trigger="" role="group" aria-label="Filters" className="flex flex-wrap gap-2">
          {FILTERS.map((f, i) => {
            const chosen = on.includes(f.id)
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={chosen}
                onClick={() => toggle(f.id)}
                data-flip={f.id}
                {...(i === 1 ? { "data-motion-track": "" } : null)}
                className={cn(
                  "h-9 cursor-pointer overflow-hidden rounded-button border text-sm font-medium whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                  chosen ? "border-transparent bg-primary text-primary-foreground" : "border-input bg-background text-foreground"
                )}
              >
                <span data-flip-counter="" className="flex h-full items-center gap-2 px-3.5">
                  {chosen ? (
                    <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0">
                      <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  ) : null}
                  {f.label}
                  {chosen ? <span className="font-normal tabular-nums opacity-80">{f.count} waiting</span> : null}
                </span>
              </button>
            )
          })}
        </div>
        <ul data-flip="list" className="mt-4 divide-y divide-border rounded-card border border-border bg-card text-card-foreground">
          {people.map((v) => (
            <li key={v.id} className="flex items-center gap-3 p-3.5">
              <Initials>{v.initials}</Initials>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{v.name}</span>
                <span className="block truncate text-sm text-muted-foreground">{v.what}, any day</span>
              </span>
              <span className="shrink-0 text-sm text-muted-foreground tabular-nums">since {v.time}</span>
            </li>
          ))}
        </ul>
      </LayoutShift>
    </Stage>
  )
}
