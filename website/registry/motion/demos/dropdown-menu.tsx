import * as React from "react"

import { DropdownMenu, type DropdownMenuProps } from "../dropdown-menu"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const ACTIONS = [
  { id: "in", label: "Check in" },
  { id: "move", label: "Move visit" },
  { id: "remind", label: "Send a reminder" },
  { id: "cancel", label: "Cancel visit", separated: true },
]
const DONE: Record<string, string> = {
  in: "Checked in. Waiting for the room.",
  move: "Moved to Friday at the same time.",
  remind: "Reminder sent by text.",
  cancel: "Cancelled. The slot is open again.",
}

const Dots = (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
    <path d="M3.5 8h.01M8 8h.01M12.5 8h.01" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
  </svg>
)

export default function Demo({ play, thumb, ...feel }: Partial<DropdownMenuProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [done, setDone] = React.useState<Record<string, string>>({})
  usePlay(play, () => setOpen((o) => !o))
  return (
    <Stage thumb={thumb} title="This morning's visits" hint="Open the menu on a visit. Arrow keys move through it; Escape closes it.">
      <ul className="divide-y divide-border rounded-card border border-border bg-card text-card-foreground">
        {VISITS.slice(0, 4).map((v, i) => (
          <li key={v.id} className="flex items-center gap-3 p-3.5">
            <Initials>{v.initials}</Initials>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{v.name}</p>
              <p className="truncate text-sm text-muted-foreground">{done[v.id] ? DONE[done[v.id]] : `${v.time}, ${v.what}, ${v.room}`}</p>
            </div>
            <div {...(i === 0 ? { "data-motion-trigger": "" } : null)}>
              <DropdownMenu
                {...feel}
                {...(i === 0 ? { open, onOpenChange: setOpen } : null)}
                align="end"
                label={Dots}
                ariaLabel={`Actions for ${v.name}`}
                buttonClassName="size-9 px-0"
                items={ACTIONS}
                onSelect={(id) => setDone((d) => ({ ...d, [v.id]: id }))}
              />
            </div>
          </li>
        ))}
      </ul>
    </Stage>
  )
}
