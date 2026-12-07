import * as React from "react"

import { SnapBack, type SnapBackHandle, type SnapBackProps } from "../snap-back"
import { createSpring, type SpringHandle } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

// Where Play's hand is heading, in pointer pixels, and how far along it lets go.
const PULL = [-330, 150]
const LET_GO = 0.6

export default function Demo({ play, thumb, ...feel }: Partial<SnapBackProps> & { play?: number; thumb?: boolean }) {
  const card = React.useRef<SnapBackHandle>(null)
  // Play's hand: a soft spring that drags the visit out and lets go while it is still moving.
  const hand = React.useRef<SpringHandle | null>(null)
  const holding = React.useRef(false)
  const letGo = () => {
    if (!holding.current) return
    holding.current = false
    const v = hand.current?.velocity()[0] ?? 0
    hand.current?.stop()
    card.current?.release(PULL[0] * v, PULL[1] * v)
  }
  React.useEffect(() => {
    hand.current = createSpring([0], { stiffness: 90, damping: 19 }, ([p]) => {
      if (!holding.current) return
      card.current?.hold(PULL[0] * p, PULL[1] * p)
      if (p >= LET_GO) letGo()
    }, { name: "pull" })
    return () => hand.current?.stop()
  }, [])
  // A second Play mid-pull lets go early.
  usePlay(play, () => {
    if (holding.current) return letGo()
    holding.current = true
    hand.current?.jump([0])
    hand.current?.to([1])
  })
  const visit = VISITS[0]
  const rest = [VISITS[5], VISITS[1], VISITS[2]]
  const line = (v: (typeof VISITS)[number]) => (
    <li key={v.id} className="flex h-12 items-center gap-3 text-sm">
      <span className="w-11 shrink-0 text-muted-foreground tabular-nums">{v.id === "jn" ? "09:00" : v.time}</span>
      <span className="min-w-0 flex-1 truncate rounded-button bg-muted px-3 py-2 text-muted-foreground">{v.name}, {v.what.toLowerCase()}</span>
    </li>
  )
  return (
    <Stage thumb={thumb} title="A full Thursday" hint="Drag Ada's visit anywhere and let go, gently or with a flick. Every other time is taken, so it springs home." zoom={1.4}>
      <div className="relative overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between border-b border-border px-4 py-3">
          <p className="text-sm font-medium">Thursday, Room 2</p>
          <p className="text-sm text-muted-foreground">No free times</p>
        </div>
        <ul className="grid gap-1.5 px-4 py-3">
          {line(rest[0])}
          <li className="flex h-12 items-center gap-3 text-sm">
            <span className="w-11 shrink-0 text-muted-foreground tabular-nums">{visit.time}</span>
            <div data-motion-trigger="" className="min-w-0 flex-1 rounded-button border border-dashed border-border">
              <SnapBack {...feel} handle={card} label={`${visit.name}, ${visit.what}, ${visit.time}`} className="-m-px rounded-button">
                <div className="flex h-12 items-center gap-2.5 rounded-button border border-border bg-background pr-3 pl-1.5 text-foreground shadow-md">
                  <Initials className="size-8">{visit.initials}</Initials>
                  <p className="min-w-0 flex-1 truncate">
                    <span className="font-medium">{visit.name}</span> <span className="text-muted-foreground">{visit.what}</span>
                  </p>
                  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground">
                    <path d="M6 3.5v.01M10 3.5v.01M6 8v.01M10 8v.01M6 12.5v.01M10 12.5v.01" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
                  </svg>
                </div>
              </SnapBack>
            </div>
          </li>
          {thumb ? line(rest[1]) : rest.slice(1).map(line)}
        </ul>
      </div>
    </Stage>
  )
}
