import * as React from "react"

import { ShrinkingHeader, type ShrinkingHeaderProps } from "../shrinking-header"
import { onFrame, prefersReducedMotion } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

const SCROLL_MS = 900

export default function Demo({ play, thumb, ...feel }: Partial<ShrinkingHeaderProps> & { play?: number; thumb?: boolean }) {
  const panel = React.useRef<HTMLDivElement>(null)
  const down = React.useRef(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play scrolls the panel itself: down the list, and the next time back to the top.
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
    <Stage thumb={thumb} title="Room 2, Thursday" hint="Scroll the list slowly. The header gives up its height over the first stretch and stays as a short bar." zoom={1.4}>
      <div data-motion-trigger="" className="overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <ShrinkingHeader
          {...feel}
          scrollRef={panel}
          title="Room 2"
          subtitle="Thursday, 6 visits, the first at 09:40"
          className="h-80"
          action={
            <button type="button" className="inline-flex h-9 cursor-pointer items-center rounded-button border border-input bg-background px-3 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              Add a visit
            </button>
          }
        >
          <ul className="divide-y divide-border px-4">
            {VISITS.map((v) => (
              <li key={v.id} className="flex gap-3 py-3">
                <Initials>{v.initials}</Initials>
                <div className="min-w-0 flex-1 text-sm">
                  <p className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-medium">{v.name}</span>
                    <span className="shrink-0 text-muted-foreground tabular-nums">{v.time}</span>
                  </p>
                  <p className="text-muted-foreground">{v.what}</p>
                  {thumb ? null : <p className="mt-1 text-muted-foreground">{v.note}</p>}
                </div>
              </li>
            ))}
          </ul>
        </ShrinkingHeader>
      </div>
    </Stage>
  )
}
