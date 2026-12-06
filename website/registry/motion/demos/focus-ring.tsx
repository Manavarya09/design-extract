import * as React from "react"

import { FocusRing, type FocusRingProps } from "../focus-ring"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const WAYS = ["Text", "Email", "Phone call"]
const CHOSEN = "border-transparent bg-primary text-primary-foreground"

export default function Demo({ play, thumb, ...feel }: Partial<FocusRingProps> & { play?: number; thumb?: boolean }) {
  const [way, setWay] = React.useState(1)
  const [shown, setShown] = React.useState(false)
  // Play shows the ring on the first button, as Tab would; the next Play takes it away.
  usePlay(play, () => setShown((s) => !s))
  const visit = VISITS[3]
  return (
    <Stage thumb={thumb} title="How to remind them" hint="Press Tab to walk through the buttons. Then press one with the mouse: no ring." zoom={1.5}>
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">Reminded by {WAYS[way].toLowerCase()} the day before.</p>
          </div>
        </div>
        <div role="group" aria-label="Remind by" className="mt-4 flex flex-wrap gap-2.5 border-t border-border pt-4">
          {WAYS.map((name, i) => (
            <FocusRing
              key={name}
              {...feel}
              {...(i === 0 ? { "data-motion-trigger": "", focused: shown } : null)}
              aria-pressed={way === i}
              className={way === i ? CHOSEN : undefined}
              onClick={() => setWay(i)}
            >
              {name}
            </FocusRing>
          ))}
        </div>
      </div>
    </Stage>
  )
}
