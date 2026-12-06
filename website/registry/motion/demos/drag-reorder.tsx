import * as React from "react"

import { DragReorder, type DragReorderProps } from "../drag-reorder"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const WAITING = [
  { ...VISITS[5], line: "Check-up, any morning" },
  { ...VISITS[3], line: "Consultation, before Friday" },
  { ...VISITS[4], line: "X-ray review, any time" },
  { ...VISITS[0], line: "Check-up, after 15:00" },
  { ...VISITS[2], line: "Hygienist, next week" },
]

export default function Demo({ play, thumb, ...feel }: Partial<DragReorderProps> & { play?: number; thumb?: boolean }) {
  const people = WAITING.slice(0, thumb ? 4 : 5)
  const [order, setOrder] = React.useState(() => people.map((p) => p.id))
  // Play moves Ravi from second to last, then back to second.
  const mover = people[1].id
  usePlay(play, () =>
    setOrder((ids) => {
      const rest = ids.filter((id) => id !== mover)
      return ids.indexOf(mover) === 1 ? [...rest, mover] : [rest[0], mover, ...rest.slice(1)]
    })
  )
  const items = order.map((id, i) => {
    const p = people.find((q) => q.id === id)!
    return {
      id,
      label: p.name,
      content: (
        <div {...(id === mover ? { "data-motion-track": "" } : null)} className="flex items-center gap-3 py-2.5 pr-3.5">
          <Initials>{p.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{p.name}</p>
            <p className="truncate text-sm text-muted-foreground">{p.line}</p>
          </div>
          <p className="text-sm text-muted-foreground tabular-nums">{i === 0 ? "Next" : `${i + 1}`}</p>
        </div>
      ),
    }
  })
  return (
    <Stage thumb={thumb} title="Waiting list" hint="Drag a row to change who is offered the next free slot. Or Tab to a handle, press Space, and use the arrow keys." zoom={1.4}>
      <div data-motion-trigger="" className={thumb ? "min-h-[17rem]" : "min-h-[23rem]"}>
        <DragReorder {...feel} items={items} onReorder={setOrder} label="Waiting list, in the order people are offered a slot" />
      </div>
    </Stage>
  )
}
