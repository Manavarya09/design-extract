import * as React from "react"

import { RubberBand, type RubberBandProps } from "../rubber-band"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<RubberBandProps> & { play?: number; thumb?: boolean }) {
  // Play pulls the list down past its first row and holds it; the next lets go.
  const [pull, setPull] = React.useState(0)
  usePlay(play, () => setPull((p) => (p ? 0 : 160)))
  return (
    <Stage thumb={thumb} title="Today's visits" hint="Drag the list down past its first visit, or up past its last, and let go. Throw it at an end to see it run over and settle." zoom={1.45}>
      <div className="overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="relative z-10 flex items-baseline justify-between border-b border-border bg-card px-5 py-3.5">
          <p className="text-sm font-medium">Thursday</p>
          <p className="text-sm text-muted-foreground">{VISITS.length} visits</p>
        </div>
        <div data-motion-trigger="">
          <RubberBand {...feel} pull={pull} label="Today's visits" className="h-64 rounded-b-card">
            <ul className="divide-y divide-border">
              {VISITS.map((v) => (
                <li key={v.id} className="flex items-center gap-3 px-5 py-2.5">
                  <Initials>{v.initials}</Initials>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{v.name}</p>
                    <p className="truncate text-sm text-muted-foreground">{v.what}, {v.room}</p>
                  </div>
                  <p className="shrink-0 text-sm text-muted-foreground tabular-nums">{v.time}</p>
                </li>
              ))}
            </ul>
          </RubberBand>
        </div>
      </div>
    </Stage>
  )
}
