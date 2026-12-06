import * as React from "react"

import { cn } from "@/lib/utils"

import { OriginPopover, type OriginPopoverProps } from "../popover"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage, VISITS } from "./_harbor"

const ROOMS = ["Room 1", "Room 2", "Room 3"]

export default function Demo({ play, thumb, ...feel }: Partial<OriginPopoverProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [rooms, setRooms] = React.useState(ROOMS)
  usePlay(play, () => setOpen((o) => !o))
  const visits = VISITS.slice(0, thumb ? 4 : 5)
  const shown = visits.filter((v) => rooms.includes(v.room))
  return (
    <Stage thumb={thumb} title="Filter the diary" hint="Press Rooms. It grows from the corner of the button; press again while it is still arriving.">
      <div className="rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Thursday 10 December</p>
            <p className="text-sm text-muted-foreground">
              {shown.length} of {visits.length} visits shown
            </p>
          </div>
          <div data-motion-trigger="">
            <OriginPopover
              {...feel}
              open={open}
              onOpenChange={setOpen}
              align="end"
              title="Show visits in"
              label={
                <>
                  Rooms
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 text-muted-foreground">
                    <path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </>
              }
            >
              <div className="-mx-2 grid">
                {ROOMS.map((room) => {
                  const on = rooms.includes(room)
                  return (
                    <button
                      key={room}
                      type="button"
                      role="checkbox"
                      aria-checked={on}
                      onClick={() => setRooms((list) => (on ? list.filter((r) => r !== room) : ROOMS.filter((r) => r === room || list.includes(r))))}
                      className="flex h-10 cursor-pointer items-center gap-3 rounded-button px-2 text-left text-sm hover:bg-foreground/10 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                    >
                      <span className={cn("grid size-4 shrink-0 place-items-center rounded-sm border", on ? "border-primary bg-primary text-primary-foreground" : "border-input")}>
                        {on ? (
                          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-3">
                            <path d="M3.5 8.5l3 3 6-7" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        ) : null}
                      </span>
                      <span className="flex-1">{room}</span>
                      <span className="text-muted-foreground tabular-nums">{visits.filter((v) => v.room === room).length}</span>
                    </button>
                  )
                })}
              </div>
              <div className="mt-3 flex justify-end border-t border-border pt-3">
                <button type="button" className={cn(BTN, "h-9")} onClick={() => setOpen(false)}>
                  Done
                </button>
              </div>
            </OriginPopover>
          </div>
        </div>
        <ul className={cn("divide-y divide-border border-t border-border text-sm", thumb ? "min-h-[11.5rem]" : "min-h-[14.5rem]")}>
          {shown.map((v) => (
            <li key={v.id} className="flex items-baseline gap-4 px-4 py-3">
              <span className="text-muted-foreground tabular-nums">{v.time}</span>
              <span className="min-w-0 flex-1 truncate">{v.name}</span>
              <span className="text-muted-foreground">{v.room}</span>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  )
}
