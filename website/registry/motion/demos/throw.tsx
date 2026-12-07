import * as React from "react"

import { Throw, type ThrowHandle, type ThrowProps } from "../throw"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<ThrowProps> & { play?: number; thumb?: boolean }) {
  const card = React.useRef<ThrowHandle>(null)
  const away = React.useRef(false)
  // Play throws the card to the far corner; the next Play throws it back.
  usePlay(play, () => {
    away.current = !away.current
    const way = away.current ? 1 : -1
    card.current?.throw(way * 1100, way * 620)
  })
  const next = VISITS[0]
  return (
    <Stage thumb={thumb} title="Out of the way" hint="Throw the Up next card across the diary. It glides on at the speed you let go, and the edges give a little." zoom={1.35}>
      <div className="flex h-80 flex-col overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-medium">Today</p>
          <p className="text-sm text-muted-foreground">6 visits</p>
        </div>
        <div className="relative min-h-0 flex-1">
        <ul className="divide-y divide-border px-4 text-sm">
          {VISITS.map((v) => (
            <li key={v.id} className="flex items-baseline gap-4 py-2.5">
              <span className="w-11 shrink-0 text-muted-foreground tabular-nums">{v.time}</span>
              <span className="min-w-0 flex-1 truncate">{v.name}</span>
              <span className="shrink-0 text-muted-foreground">{v.room}</span>
            </li>
          ))}
        </ul>
        <div data-motion-trigger="">
          <Throw {...feel} handle={card} label={`Up next: ${next.name}, ${next.room}, ${next.time}`} className="absolute top-3 left-3 rounded-card">
            <div className="flex w-44 items-center gap-2.5 rounded-card bg-primary p-2.5 text-primary-foreground shadow-lg">
              <Initials>{next.initials}</Initials>
              <div className="min-w-0 text-sm leading-tight">
                <p>Up next</p>
                <p className="truncate font-medium">{next.name}</p>
              </div>
            </div>
          </Throw>
        </div>
        </div>
      </div>
    </Stage>
  )
}
