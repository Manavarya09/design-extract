import * as React from "react"

import { LongPress, type LongPressProps } from "../long-press"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const ACTIONS = [
  { id: "in", label: "Check in" },
  { id: "move", label: "Move to another time" },
  { id: "remind", label: "Send a reminder" },
  { id: "cancel", label: "Cancel the visit" },
]
const SAID: Record<string, string> = { in: "Checked in", move: "Choosing a new time", remind: "Reminder sent", cancel: "Cancelled" }

export default function Demo({ play, thumb, ...feel }: Partial<LongPressProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [held, setHeld] = React.useState(false)
  const [said, setSaid] = React.useState("")
  // Play holds the first row until its menu opens; the next Play closes it.
  usePlay(play, () => {
    if (open || held) {
      setHeld(false)
      return setOpen(false)
    }
    setHeld(true)
  })
  return (
    <Stage thumb={thumb} title="This morning" hint="Press a visit and keep holding: it swells, then offers its menu. Shift F10 or a right click opens the same menu at once." zoom={1.35}>
      <div className={thumb ? "pb-28" : "pb-36"}>
        <div className="rounded-card border border-border bg-card text-card-foreground">
          <div className="flex items-baseline justify-between gap-4 border-b border-border px-4 py-3">
            <p className="text-sm font-medium">Room 2</p>
            <p role="status" className="truncate text-sm text-muted-foreground">{said || "3 visits before noon"}</p>
          </div>
          <ul className="px-3 py-2">
            {[VISITS[0], VISITS[3], VISITS[5]].map((v, i) => (
              <li key={v.id}>
                <LongPress
                  {...feel}
                  {...(i === 0 ? { "data-motion-trigger": "", held, open, onOpenChange: (next: boolean) => { setOpen(next); setHeld(false) } } : null)}
                  items={ACTIONS}
                  menuLabel={`Actions for ${v.name}`}
                  onSelect={(id) => setSaid(`${v.name.split(" ")[0]}: ${SAID[id]}`)}
                  onClick={() => setSaid(`${v.name}, ${v.what.toLowerCase()} at ${v.time}`)}
                  className="rounded-button"
                >
                  <span className="flex items-center gap-3 px-2.5 py-2.5">
                    <Initials>{v.initials}</Initials>
                    <span className="min-w-0 flex-1 text-sm">
                      <span className="block truncate font-medium">{v.name}</span>
                      <span className="block truncate text-muted-foreground">{v.what}</span>
                    </span>
                    <span className="shrink-0 text-sm text-muted-foreground tabular-nums">{v.time}</span>
                  </span>
                </LongPress>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Stage>
  )
}
