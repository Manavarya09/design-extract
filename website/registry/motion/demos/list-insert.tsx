import * as React from "react"

import { ListInsert, type ListInsertProps } from "../list-insert"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS, type Visit } from "./_harbor"

// Jonas is on the waiting list for an earlier time; 10:30 has come free.
const EXTRA: Visit = { ...VISITS[5], time: "10:30" }

export default function Demo({ play, thumb, ...feel }: Partial<ListInsertProps> & { play?: number; thumb?: boolean }) {
  const [added, setAdded] = React.useState(false)
  usePlay(play, () => setAdded((on) => !on))
  const base = VISITS.slice(0, thumb ? 3 : 4)
  const visits = added ? [...base.slice(0, 2), EXTRA, ...base.slice(2)] : base
  const items = visits.map((v) => ({
    id: v.id,
    label: `${v.name}, ${v.time}`,
    content: (
      // The row under the new one is the one to watch: it moves the whole way.
      <div {...(v.id === base[2].id ? { "data-motion-track": "" } : null)} className="flex items-center gap-3 rounded-card border border-border bg-card p-3.5 text-card-foreground">
        <Initials>{v.initials}</Initials>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{v.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {v.what}, {v.room}
            {v.id === EXTRA.id ? ", from the waiting list" : ""}
          </p>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">{v.time}</p>
      </div>
    ),
  }))
  return (
    <Stage thumb={thumb} title="This morning" hint="Give Jonas the free 10:30. Take it back while the rows are still moving." zoom={1.4}>
      <div className={thumb ? "min-h-[22rem]" : "min-h-[25rem]"}>
        <div className="mb-3 flex min-h-10 items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">{visits.length} visits before noon</p>
          <button type="button" data-motion-trigger="" className={`${BTN} min-w-40`} onClick={() => setAdded((on) => !on)}>
            {added ? "Take it back" : "Add Jonas at 10:30"}
          </button>
        </div>
        <ListInsert {...feel} items={items} label="Visits this morning" />
      </div>
    </Stage>
  )
}
