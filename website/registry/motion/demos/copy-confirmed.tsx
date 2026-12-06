import * as React from "react"

import { CopyConfirmed, type CopyConfirmedProps } from "../copy-confirmed"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<CopyConfirmedProps> & { play?: number; thumb?: boolean }) {
  const [shown, setShown] = React.useState(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play shows the tick for as long as a press would; a second Play takes it away early.
  usePlay(play, () => {
    stop.current?.()
    if (shown) return setShown(false)
    setShown(true)
    stop.current = after(feel.hold ?? 1800, () => setShown(false))
  })
  const visit = VISITS[0]
  const rows = [
    { name: "Booking link", value: "harbor.example/b/ada-okafor-7q2" },
    { name: "Patient number", value: "HB-20418" },
  ]
  return (
    <Stage thumb={thumb} title="Send a booking link" hint="Press a copy button. Press it again while the tick is still showing." zoom={1.4}>
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">Chooses her own time from the link.</p>
          </div>
        </div>
        <dl className="mt-4 divide-y divide-border border-t border-border">
          {rows.map((row, i) => (
            <div key={row.name} className="flex items-center gap-3 py-3 last:pb-0">
              <div className="min-w-0 flex-1">
                <dt className="text-sm text-muted-foreground">{row.name}</dt>
                <dd className="truncate text-sm font-medium tabular-nums">{row.value}</dd>
              </div>
              <CopyConfirmed
                {...feel}
                {...(i === 0 ? { "data-motion-trigger": "", copied: shown || undefined } : null)}
                value={row.value}
                label={`Copy ${row.name.toLowerCase()}`}
                copiedLabel={`${row.name} copied`}
              />
            </div>
          ))}
        </dl>
      </div>
    </Stage>
  )
}
