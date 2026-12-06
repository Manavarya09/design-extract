import * as React from "react"

import { ScrollEdgeFade, type ScrollEdgeFadeProps } from "../scroll-edge-fade"
import { onFrame, prefersReducedMotion } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage } from "./_harbor"

const SCROLL_MS = 1100
const WAITING = [
  ["JN", "Jonas Nyberg", "Any earlier time"],
  ["NH", "Noor Haddad", "A morning, before Friday"],
  ["EV", "Elias Varga", "After 16:00"],
  ["PM", "Priya Menon", "Room 1, any day"],
  ["OL", "Oskar Lund", "Monday or Tuesday"],
  ["HS", "Hana Sato", "The first free hygienist"],
  ["LM", "Luca Moretti", "A morning next week"],
  ["AO", "Ada Okafor", "Follow-up, within a month"],
  ["RS", "Ravi Sandhu", "Any time with Dr Lindqvist"],
]

export default function Demo({ play, thumb, ...feel }: Partial<ScrollEdgeFadeProps> & { play?: number; thumb?: boolean }) {
  const panel = React.useRef<HTMLDivElement>(null)
  const down = React.useRef(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play scrolls the panel itself: to the end of the list, and the next time back to the top.
  usePlay(play, () => {
    const el = panel.current
    if (!el) return
    stop.current?.()
    down.current = !down.current
    const from = el.scrollTop
    const to = down.current ? el.scrollHeight - el.clientHeight : 0
    if (prefersReducedMotion()) {
      el.scrollTop = to
      return
    }
    let t = 0
    stop.current = onFrame((dt) => {
      t = Math.min(t + dt / (SCROLL_MS / 1000), 1)
      el.scrollTop = from + (to - from) * (t * t * (3 - 2 * t))
      if (t >= 1) stop.current?.()
    })
  })
  return (
    <Stage thumb={thumb} title="Waiting for an earlier time" hint="Scroll the list. An edge fades only while there are more people beyond it." zoom={1.4}>
      <div data-motion-trigger="" className="overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between gap-4 border-b border-border px-4 py-3">
          <p className="text-sm font-medium">Waiting list</p>
          <p className="text-sm text-muted-foreground">{WAITING.length} people</p>
        </div>
        <ScrollEdgeFade {...feel} scrollRef={panel} label="Waiting list" tone="from-card" className="h-60">
          <ul className="px-4 py-1">
            {WAITING.map(([initials, name, wants]) => (
              <li key={initials} className="flex items-center gap-3 py-2.5">
                <Initials>{initials}</Initials>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="truncate font-medium">{name}</p>
                  <p className="truncate text-muted-foreground">{wants}</p>
                </div>
              </li>
            ))}
          </ul>
        </ScrollEdgeFade>
      </div>
    </Stage>
  )
}
