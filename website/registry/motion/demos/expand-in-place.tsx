import * as React from "react"

import { ExpandInPlace, type ExpandInPlaceProps } from "../expand-in-place"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<ExpandInPlaceProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState<string | null>(null)
  const visits = VISITS.slice(0, thumb ? 3 : 4)
  usePlay(play, () => setOpen((id) => (id === visits[0].id ? null : visits[0].id)))
  const items = visits.map((v) => ({
    id: v.id,
    title: v.name,
    line: `${v.time}, ${v.what}, ${v.room}`,
    lead: <Initials>{v.initials}</Initials>,
    detail: (
      <div className="border-t border-border pt-3.5">
        <p className="leading-relaxed text-muted-foreground">{v.note}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="button" className={BTN}>Check in</button>
          <button type="button" className={BTN_QUIET}>Move visit</button>
        </div>
      </div>
    ),
  }))
  return (
    <Stage thumb={thumb} title="This morning" hint="Open a visit. Open another while the first is still moving." zoom={1.35}>
      <div data-motion-trigger="" className="min-h-[26rem]">
        <ExpandInPlace {...feel} items={items} value={open} onValueChange={setOpen} />
      </div>
    </Stage>
  )
}
