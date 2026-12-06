import * as React from "react"

import { PinToTop, type PinToTopProps } from "../pin-to-top"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<PinToTopProps> & { play?: number; thumb?: boolean }) {
  const visits = VISITS.slice(0, thumb ? 4 : 5)
  const [pinned, setPinned] = React.useState<string[]>([])
  // Play pins Ravi, fourth in the list, then unpins him.
  const who = visits[3].id
  usePlay(play, () => setPinned((ids) => (ids.includes(who) ? ids.filter((id) => id !== who) : [...ids, who])))
  const items = visits.map((v) => ({
    id: v.id,
    label: v.name,
    content: (
      <div {...(v.id === who ? { "data-motion-track": "" } : null)} className="flex items-center gap-3 py-2.5 pr-2 pl-3.5">
        <Initials>{v.initials}</Initials>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{v.name}</p>
          <p className="truncate text-sm text-muted-foreground">
            {v.what}, {v.room}
          </p>
        </div>
        <p className="text-sm text-muted-foreground tabular-nums">{v.time}</p>
      </div>
    ),
  }))
  return (
    <Stage thumb={thumb} title="This morning" hint="Pin a visit to keep it at the top. Unpin it and it goes back to its time." zoom={1.4}>
      <div data-motion-trigger="" className={thumb ? "min-h-[17rem]" : "min-h-[23rem]"}>
        <PinToTop {...feel} items={items} pinned={pinned} onPinnedChange={setPinned} label="Visits this morning" />
      </div>
    </Stage>
  )
}
