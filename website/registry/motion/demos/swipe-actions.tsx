import * as React from "react"

import { SwipeActions, type SwipeActionsProps } from "../swipe-actions"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const CHECK = (
  <svg viewBox="0 0 16 16" className="size-4">
    <path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const BACK = (
  <svg viewBox="0 0 16 16" className="size-4">
    <path d="M6 4L3 7l3 3M3.5 7H10a3 3 0 010 6H7.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const BELL = (
  <svg viewBox="0 0 16 16" className="size-4">
    <path d="M4 11V7.5a4 4 0 018 0V11l1 1.5H3L4 11zM6.75 14h2.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)

export default function Demo({ play, thumb, ...feel }: Partial<SwipeActionsProps> & { play?: number; thumb?: boolean }) {
  const visits = VISITS.slice(0, thumb ? 3 : 4)
  const [open, setOpen] = React.useState<string | null>(null)
  const [arrived, setArrived] = React.useState<string[]>([])
  const [reminded, setReminded] = React.useState<string[]>([])
  const first = visits[0].id
  // Play slides the first row open, then shut.
  usePlay(play, () => setOpen((id) => (id === first ? null : first)))
  const flip = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])
  return (
    <Stage thumb={thumb} title="This morning" hint="Drag a visit to the left. A short drag shows its actions; a long one checks the patient in when you let go." zoom={1.4}>
      <ul data-motion-trigger="" aria-label="Visits this morning" className={thumb ? "grid gap-2" : "grid min-h-[20rem] content-start gap-2"}>
        {visits.map((v) => {
          const here = arrived.includes(v.id)
          return (
            <li key={v.id}>
              <SwipeActions
                {...feel}
                label={`Actions for ${v.name}`}
                open={open === v.id}
                onOpenChange={(next) => setOpen((id) => (next ? v.id : id === v.id ? null : id))}
                actions={[
                  { id: "in", label: here ? "Undo" : "Check in", icon: here ? BACK : CHECK, onAction: () => setArrived((list) => flip(list, v.id)) },
                  { id: "remind", label: reminded.includes(v.id) ? "Sent" : "Remind", icon: BELL, onAction: () => setReminded((list) => (list.includes(v.id) ? list : [...list, v.id])) },
                ]}
              >
                <div className="flex items-center gap-3 p-3.5">
                  <Initials>{v.initials}</Initials>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{v.name}</p>
                    <p className="truncate text-sm text-muted-foreground">
                      {here ? `Checked in, ${v.room}` : `${v.what}, ${v.room}`}
                      {reminded.includes(v.id) && !here ? ", reminder sent" : ""}
                    </p>
                  </div>
                  <p className="text-sm text-muted-foreground tabular-nums">{v.time}</p>
                </div>
              </SwipeActions>
            </li>
          )
        })}
      </ul>
    </Stage>
  )
}
