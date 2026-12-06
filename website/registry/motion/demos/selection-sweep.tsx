import * as React from "react"

import { SelectionSweep, type SelectionSweepProps } from "../selection-sweep"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<SelectionSweepProps> & { play?: number; thumb?: boolean }) {
  const visits = VISITS.slice(0, thumb ? 3 : 4)
  const [selected, setSelected] = React.useState<string[]>([])
  const [arrived, setArrived] = React.useState<string[]>([])
  const [reminded, setReminded] = React.useState<string[]>([])
  // Play ticks the first two visits, then clears them.
  usePlay(play, () => setSelected((ids) => (ids.length ? [] : [visits[0].id, visits[1].id])))
  const items = visits.map((v) => ({
    id: v.id,
    label: `${v.name}, ${v.time}`,
    content: (
      <div className="flex items-center gap-3 py-2.5 pr-3.5">
        <Initials>{v.initials}</Initials>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{v.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {arrived.includes(v.id) ? `Checked in, ${v.room}` : `${v.what}, ${v.room}`}
            {reminded.includes(v.id) && !arrived.includes(v.id) ? ", reminder sent" : ""}
          </p>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">{v.time}</p>
      </div>
    ),
  }))
  const done = (list: string[], ids: string[]) => [...new Set([...list, ...ids])]
  return (
    <Stage thumb={thumb} title="This morning" hint="Tick a visit or two. The bar of actions rises with the first tick and leaves with the last." zoom={1.4}>
      <div data-motion-trigger="">
        <SelectionSweep
          {...feel}
          items={items}
          selected={selected}
          onSelectedChange={setSelected}
          label="Visits this morning"
          actions={[
            { id: "in", label: "Check in", onAction: (ids) => { setArrived((list) => done(list, ids)); setSelected([]) } },
            { id: "remind", label: "Remind", onAction: (ids) => { setReminded((list) => done(list, ids)); setSelected([]) } },
          ]}
        />
      </div>
    </Stage>
  )
}
