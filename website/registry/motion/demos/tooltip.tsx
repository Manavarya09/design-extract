import * as React from "react"

import { Tooltip, type TooltipProps } from "../tooltip"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Stage, VISITS } from "./_harbor"

const icon = (d: string) => (
  <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
    <path d={d} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
)
const TOOLS = [
  { label: "Previous day", icon: icon("M10 3.5L5.5 8l4.5 4.5") },
  { label: "Next day", icon: icon("M6 3.5L10.5 8 6 12.5") },
  { label: "Add a visit", icon: icon("M8 3v10M3 8h10") },
  { label: "Print", icon: icon("M4.5 6V2.5h7V6M4.5 11.5h-2V6h11v5.5h-2M4.5 9.5h7v4h-7z") },
]

export default function Demo({ play, thumb, ...feel }: Partial<TooltipProps> & { play?: number; thumb?: boolean }) {
  // Play rests on the first button, then moves to its neighbour: the handoff.
  const [shown, setShown] = React.useState<number | null>(null)
  const steps = React.useRef<(() => void)[]>([])
  const clear = () => {
    for (const stop of steps.current) stop()
    steps.current = []
  }
  React.useEffect(() => clear, [])
  usePlay(play, () => {
    clear()
    if (shown !== null) return setShown(null)
    setShown(0)
    steps.current = [after(800, () => setShown(1)), after(1600, () => setShown(null))]
  })
  return (
    <Stage thumb={thumb} title="The diary toolbar" hint="Rest the pointer on a button, then slide to the one beside it: the second name is there at once.">
      <div className="rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-center justify-between gap-3 p-4">
          <div className="min-w-0">
            <p className="truncate text-sm font-medium">Thursday</p>
            <p className="truncate text-sm text-muted-foreground">10 December</p>
          </div>
          <div className="flex gap-1.5">
            {TOOLS.map((tool, i) => (
              <span key={tool.label} className="inline-flex" {...(i === 0 ? { "data-motion-trigger": "" } : null)}>
                <Tooltip {...feel} label={tool.label} open={shown === i ? true : undefined}>
                  {tool.icon}
                </Tooltip>
              </span>
            ))}
          </div>
        </div>
        <ul className="divide-y divide-border border-t border-border text-sm">
          {VISITS.slice(0, thumb ? 3 : 4).map((v) => (
            <li key={v.id} className="flex items-baseline gap-4 px-4 py-3">
              <span className="text-muted-foreground tabular-nums">{v.time}</span>
              <span className="min-w-0 flex-1 truncate">{v.name}</span>
              <span className="text-muted-foreground">{v.room}</span>
            </li>
          ))}
        </ul>
      </div>
    </Stage>
  )
}
