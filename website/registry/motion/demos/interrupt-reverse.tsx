import * as React from "react"

import { InterruptReverse, type InterruptReverseProps } from "../interrupt-reverse"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS } from "./_harbor"

const LANES: { mode: NonNullable<InterruptReverseProps["mode"]>; name: string; what: string }[] = [
  { mode: "spring", name: "Spring", what: "turns round and keeps its speed" },
  { mode: "transition", name: "CSS transition", what: "turns round from a standstill" },
  { mode: "restart", name: "Keyframes", what: "starts again from the far end" },
]

export default function Demo({ play, thumb, ...feel }: Partial<InterruptReverseProps> & { play?: number; thumb?: boolean }) {
  const [on, setOn] = React.useState(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play calls them in; a second Play mid-flight sends them back. A card
  // changes its own mind a moment after setting off, so the turn is seen.
  usePlay(play, () => {
    stop.current?.()
    setOn((o) => !o)
    if (thumb) stop.current = after(170, () => setOn((o) => !o))
  })
  return (
    <Stage thumb={thumb} title="Call them in, or not yet" hint="Press the button, then press it again before the cards arrive. Only the first one turns the way a real thing would." zoom={1.3}>
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex gap-6 text-sm">
            <p className="font-medium">Waiting room</p>
            <p className="text-muted-foreground">Room 2 is free</p>
          </div>
          <button type="button" data-motion-trigger="" aria-pressed={on} className={BTN} onClick={() => setOn((o) => !o)}>
            {on ? "Send back" : "Call in"}
          </button>
        </div>
        <ul className="mt-4 grid gap-4">
          {LANES.map((lane, i) => {
            const visit = VISITS[i]
            return (
              <li key={lane.mode}>
                <p className="mb-1.5 text-sm">
                  <span className="font-medium">{lane.name}</span> <span className="text-muted-foreground">{lane.what}</span>
                </p>
                <InterruptReverse {...feel} on={on} mode={lane.mode} className="rounded-card border border-dashed border-border bg-background p-1.5">
                  <div className="flex w-40 items-center gap-2.5 rounded-button border border-border bg-card py-1.5 pr-3 pl-1.5 text-card-foreground">
                    <Initials className="size-8">{visit.initials}</Initials>
                    <div className="min-w-0 text-sm leading-tight">
                      <p className="truncate font-medium">{visit.name.split(" ")[0]}</p>
                      <p className="text-muted-foreground tabular-nums">{visit.time}</p>
                    </div>
                  </div>
                </InterruptReverse>
              </li>
            )
          })}
        </ul>
      </div>
    </Stage>
  )
}
