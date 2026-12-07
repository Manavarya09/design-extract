import * as React from "react"

import { cn } from "@/lib/utils"

import { FadeThrough, type FadeThroughProps } from "../fade-through"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const VIEWS = [
  { id: "today", label: "Today", icon: "M3 6.5h10M5 2.5v2M11 2.5v2M3.5 4h9a1 1 0 0 1 1 1v7.5a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" },
  { id: "rooms", label: "Rooms", icon: "M2.5 13.5v-10a1 1 0 0 1 1-1h5a1 1 0 0 1 1 1v10M9.5 6.5h3a1 1 0 0 1 1 1v6M1.5 13.5h13M5 5.5h2M5 8.5h2" },
  { id: "messages", label: "Messages", icon: "M2.5 4a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1H7l-3 2.5V11h-.5a1 1 0 0 1-1-1z" },
]
const ROOMS: [string, string, string][] = [
  ["Room 1", "Dr Brandt", "Free until 10:10"],
  ["Room 2", "Dr Lindqvist", "Ada Okafor, check-up"],
  ["Room 3", "Hygienist", "Being cleaned"],
]
const MESSAGES: [string, string, string][] = [
  ["RS", "Ravi Sandhu", "Can I come twenty minutes early?"],
  ["IC", "Ines Carvalho", "Thank you, the reminder arrived."],
  ["JN", "Jonas Nyberg", "Is there anything before the 13th?"],
]

function View({ id, track }: { id: string; track?: boolean }) {
  const mark = track ? { "data-motion-track": "" } : null
  if (id === "today")
    return (
      <ul {...mark} className="divide-y divide-border">
        {VISITS.slice(0, 3).map((v) => (
          <li key={v.id} className="flex items-center gap-3 px-4 py-3">
            <Initials>{v.initials}</Initials>
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-medium">{v.name}</span>
              <span className="block truncate text-sm text-muted-foreground">
                {v.what}, {v.room}
              </span>
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">{v.time}</span>
          </li>
        ))}
      </ul>
    )
  if (id === "rooms")
    return (
      <div {...mark} className="grid h-[13.25rem] grid-cols-3 gap-2 p-4">
        {ROOMS.map(([room, who, state]) => (
          <div key={room} className="flex min-w-0 flex-col rounded-button border border-border bg-background p-3 text-sm text-foreground">
            <p className="font-medium">{room}</p>
            <p className="truncate text-muted-foreground">{who}</p>
            <p className="mt-auto text-pretty text-muted-foreground">{state}</p>
          </div>
        ))}
      </div>
    )
  return (
    <ul {...mark} className="grid gap-2 p-4">
      {MESSAGES.map(([initials, name, text]) => (
        <li key={name} className="flex items-start gap-3">
          <Initials>{initials}</Initials>
          <span className="min-w-0 flex-1 rounded-button bg-secondary px-3 py-2 text-sm text-secondary-foreground">
            <span className="block font-medium">{name}</span>
            <span className="block truncate opacity-80">{text}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function Demo({ play, thumb, ...feel }: Partial<FadeThroughProps> & { play?: number; thumb?: boolean }) {
  const uid = React.useId()
  const [view, setView] = React.useState("today")
  usePlay(play, () => setView((v) => (v === "today" ? "rooms" : "today")))
  const tabs = React.useRef<(HTMLButtonElement | null)[]>([])
  const index = VIEWS.findIndex((v) => v.id === view)
  const onKeyDown = (event: React.KeyboardEvent) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0
    if (!step) return
    event.preventDefault()
    const next = (index + step + VIEWS.length) % VIEWS.length
    tabs.current[next]?.focus({ preventScroll: true })
    setView(VIEWS[next].id)
  }
  return (
    <Stage thumb={thumb} title="The front desk" hint="Go to another part of the app: the old view is gone before the new one arrives." zoom={1.3}>
      <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <FadeThrough {...feel} viewKey={view} role="tabpanel" id={`${uid}-panel`} aria-labelledby={`${uid}-${view}`} className="min-h-[13.25rem]">
          <View id={view} track={view === "rooms"} />
        </FadeThrough>
        <div data-motion-trigger="" role="tablist" aria-label="Harbor" onKeyDown={onKeyDown} className="grid grid-cols-3 border-t border-border">
          {VIEWS.map((v, i) => {
            const on = v.id === view
            return (
              <button
                key={v.id}
                ref={(el) => {
                  tabs.current[i] = el
                }}
                type="button"
                role="tab"
                id={`${uid}-${v.id}`}
                aria-selected={on}
                aria-controls={`${uid}-panel`}
                tabIndex={on ? 0 : -1}
                onClick={() => setView(v.id)}
                className={cn(
                  "grid cursor-pointer justify-items-center gap-1 py-2.5 text-xs font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                  on ? "text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className={cn("grid h-7 w-14 place-items-center rounded-full", on && "bg-muted")}>
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                    <path d={v.icon} fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </span>
                {v.label}
              </button>
            )
          })}
        </div>
      </div>
    </Stage>
  )
}
