import * as React from "react"

import { CardToPage, type CardToPageProps } from "../card-to-page"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<CardToPageProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState<string | null>(null)
  const visits = VISITS.slice(0, 5)
  // Play opens the second visit, so the card is seen to travel as well as grow.
  usePlay(play, () => setOpen((id) => (id ? null : visits[1].id)))
  const items = visits.map((v) => ({
    id: v.id,
    title: v.name,
    line: `${v.time}, ${v.what}`,
    lead: <Initials>{v.initials}</Initials>,
    detail: (
      <div className="flex h-full flex-col text-sm">
        <p className="border-t border-border pt-3.5 leading-relaxed text-muted-foreground">{v.note}</p>
        <dl className="mt-3.5 divide-y divide-border border-y border-border">
          {[["Room", v.room], ["Clinician", "Dr Lindqvist"], ["Reminder", "Text, the day before"]].map(([what, value]) => (
            <div key={what} className="flex items-baseline justify-between gap-4 py-2.5">
              <dt className="text-muted-foreground">{what}</dt>
              <dd className="min-w-0 truncate text-right">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-auto flex flex-wrap gap-2 pt-4">
          <button type="button" className={BTN}>Check in</button>
          <button type="button" className={BTN_QUIET}>Move visit</button>
        </div>
      </div>
    ),
  }))
  return (
    <Stage thumb={thumb} title="This morning" hint="Open a visit: the card grows into the page. Back, or Escape, returns it to its place." zoom={1.25}>
      <div data-motion-trigger="">
        <CardToPage {...feel} items={items} value={open} onValueChange={setOpen} />
      </div>
    </Stage>
  )
}
