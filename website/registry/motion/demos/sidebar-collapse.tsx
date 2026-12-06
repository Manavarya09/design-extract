import * as React from "react"

import { SidebarCollapse, type SidebarCollapseProps } from "../sidebar-collapse"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const ITEMS = [
  { id: "today", label: "Today", icon: icon("M3 6.5h10M5 2.5v2M11 2.5v2M3.5 4h9a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z") },
  { id: "patients", label: "Patients", icon: icon("M8 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zM3 13.5c.6-2.2 2.5-3.5 5-3.5s4.4 1.3 5 3.5") },
  { id: "rooms", label: "Rooms", icon: icon("M2.5 13.5v-10a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v10M9.5 6.5h3a1 1 0 0 1 1 1v6M1.5 13.5h13M5 5.5h2M5 8.5h2") },
  { id: "messages", label: "Messages", icon: icon("M2.5 4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H7l-3 2.5V11h-.5a1 1 0 0 1-1-1z") },
  { id: "waiting", label: "Waiting list", icon: icon("M8 4.5V8l2.5 1.5M14 8A6 6 0 1 1 2 8a6 6 0 0 1 12 0z") },
]

export default function Demo({ play, thumb, ...feel }: Partial<SidebarCollapseProps> & { play?: number; thumb?: boolean }) {
  const [collapsed, setCollapsed] = React.useState(false)
  const [current, setCurrent] = React.useState("today")
  usePlay(play, () => setCollapsed((c) => !c))
  return (
    <Stage thumb={thumb} title="Room for the diary" hint="Collapse the sidebar to its icons and open it again, as fast as you like." zoom={1.3}>
      <div data-motion-trigger="">
        <SidebarCollapse {...feel} items={ITEMS} current={current} onSelect={setCurrent} collapsed={collapsed} onCollapsedChange={setCollapsed} label="Harbor">
          <div className="p-4">
            <div className="flex items-baseline justify-between gap-3">
              <p className="truncate text-sm font-medium">{ITEMS.find((i) => i.id === current)?.label}</p>
              <p className="shrink-0 text-sm text-muted-foreground tabular-nums">12 June</p>
            </div>
            <ul className="mt-3 divide-y divide-border border-t border-border">
              {VISITS.slice(0, 4).map((v) => (
                <li key={v.id} className="flex items-center gap-3 py-2.5">
                  <Initials className="max-sm:hidden">{v.initials}</Initials>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{v.name}</span>
                    <span className="block truncate text-sm text-muted-foreground">
                      {v.what}, {v.room}
                    </span>
                  </span>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{v.time}</span>
                </li>
              ))}
            </ul>
          </div>
        </SidebarCollapse>
      </div>
    </Stage>
  )
}
