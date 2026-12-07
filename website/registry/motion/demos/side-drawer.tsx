import * as React from "react"

import { cn } from "@/lib/utils"

import { SideDrawer, type SideDrawerProps } from "../side-drawer"
import { usePlay } from "../../preview/motion-host"
import { Stage, VISITS } from "./_harbor"

const PLACES = [
  { name: "Diary", count: "6" },
  { name: "Patients", count: "" },
  { name: "Waiting list", count: "14" },
  { name: "Reminders", count: "3" },
  { name: "Rooms", count: "" },
]

export default function Demo({ play, thumb, ...feel }: Partial<SideDrawerProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [place, setPlace] = React.useState(0)
  usePlay(play, () => setOpen((o) => !o))
  return (
    <Stage thumb={thumb} title="Find your way round" hint="Open the menu. Press Escape, or the page behind, while the drawer is still arriving." zoom={1.45}>
      <div className="relative h-96 overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-center gap-2 border-b border-border py-2.5 pr-5 pl-2.5">
          <button
            type="button"
            data-motion-trigger=""
            aria-label="Menu"
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
            className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-button text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
              <path d="M2.5 4.5h11M2.5 8h11M2.5 11.5h11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
          </button>
          <p className="text-sm font-medium">{PLACES[place].name}</p>
          <p className="ml-auto text-sm text-muted-foreground">Thursday</p>
        </div>
        <ul className="divide-y divide-border">
          {VISITS.slice(0, 5).map((v) => (
            <li key={v.id} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm">
              <span className="truncate">{v.name}</span>
              <span className="shrink-0 text-muted-foreground tabular-nums">{v.time}</span>
            </li>
          ))}
        </ul>
        <SideDrawer {...feel} open={open} onOpenChange={setOpen} title="Harbor">
          <nav aria-label="Places">
            <ul className="grid gap-0.5">
              {PLACES.map((p, i) => (
                <li key={p.name}>
                  <button
                    type="button"
                    aria-current={i === place ? "page" : undefined}
                    onClick={() => { setPlace(i); setOpen(false) }}
                    className={cn(
                      "flex h-9 w-full cursor-pointer items-center justify-between gap-3 rounded-button px-2.5 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                      i === place ? "bg-accent font-medium text-accent-foreground" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>{p.name}</span>
                    <span className="tabular-nums">{p.count}</span>
                  </button>
                </li>
              ))}
            </ul>
          </nav>
        </SideDrawer>
      </div>
    </Stage>
  )
}
