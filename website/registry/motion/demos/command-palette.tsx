import * as React from "react"

import { cn } from "@/lib/utils"

import { CommandPalette, type CommandPaletteProps } from "../command-palette"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Stage, VISITS } from "./_harbor"

const COMMANDS = [
  { id: "book", label: "Book a visit", hint: "Visits", keywords: "new add" },
  { id: "move", label: "Move a visit", hint: "Visits", keywords: "reschedule" },
  { id: "checkin", label: "Check in a patient", hint: "Visits", keywords: "arrive" },
  { id: "remind", label: "Send a reminder", hint: "Visits", keywords: "text message" },
  { id: "patient", label: "Add a patient", hint: "Patients", keywords: "new register" },
  { id: "waiting", label: "Open the waiting list", hint: "Go to" },
  { id: "rooms", label: "Open the room plan", hint: "Go to" },
  { id: "print", label: "Print today's diary", hint: "Diary" },
]

export default function Demo({ play, thumb, ...feel }: Partial<CommandPaletteProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [query, setQuery] = React.useState("")
  const [ran, setRan] = React.useState<string | null>(null)
  // Play opens it and then types for you, so the height is seen to follow.
  const typing = React.useRef<(() => void)[]>([])
  const stop = () => {
    for (const cancel of typing.current) cancel()
    typing.current = []
  }
  React.useEffect(() => stop, [])
  usePlay(play, () => {
    stop()
    if (open) return setOpen(false)
    setOpen(true)
    typing.current = [after(650, () => setQuery("o")), after(800, () => setQuery("op")), after(950, () => setQuery("ope")), after(1100, () => setQuery("open"))]
  })
  const done = COMMANDS.find((c) => c.id === ran)
  return (
    <Stage thumb={thumb} title="Find anything" hint="Open the palette and type: the list is replaced at once and the panel's height follows it.">
      <div className="rounded-card border border-border bg-card text-card-foreground">
        <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Thursday 10 December</p>
            <p className="truncate text-sm text-muted-foreground">{done ? `Done: ${done.label.toLowerCase()}.` : "6 visits, 14 on the waiting list"}</p>
          </div>
          <button type="button" data-motion-trigger="" className={cn(BTN_QUIET, "gap-3 font-normal text-muted-foreground")} onClick={() => setOpen(true)}>
            Search
            <kbd className="rounded-sm border border-border px-1.5 font-sans text-xs">Ctrl K</kbd>
          </button>
        </div>
        <ul className="divide-y divide-border border-t border-border text-sm">
          {VISITS.slice(0, 4).map((v) => (
            <li key={v.id} className="flex items-baseline gap-4 px-4 py-3">
              <span className="text-muted-foreground tabular-nums">{v.time}</span>
              <span className="min-w-0 flex-1 truncate">{v.name}</span>
              <span className="text-muted-foreground">{v.room}</span>
            </li>
          ))}
        </ul>
      </div>
      <CommandPalette
        {...feel}
        open={open}
        onOpenChange={(next) => {
          if (!next) stop()
          setOpen(next)
        }}
        commands={COMMANDS}
        query={query}
        onQueryChange={(next) => {
          stop()
          setQuery(next)
        }}
        onSelect={setRan}
        className={thumb ? "[zoom:1.35]" : undefined}
      />
    </Stage>
  )
}
