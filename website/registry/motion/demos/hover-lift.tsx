import * as React from "react"

import { HoverLift, type HoverLiftProps } from "../hover-lift"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<HoverLiftProps> & { play?: number; thumb?: boolean }) {
  const [shown, setShown] = React.useState(false)
  const [opened, setOpened] = React.useState<string | null>(null)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play lifts the first card for a moment; a second Play mid-flight puts it down.
  usePlay(play, () => {
    stop.current?.()
    if (shown) return setShown(false)
    setShown(true)
    stop.current = after(700, () => setShown(false))
  })
  return (
    <Stage thumb={thumb} title="This morning" hint="Move the pointer over a visit, or reach it with Tab." zoom={1.4}>
      <ul className="grid gap-3">
        {VISITS.slice(0, 3).map((v, i) => (
          <li key={v.id}>
            <HoverLift {...feel} {...(i === 0 ? { "data-motion-trigger": "", hovered: shown } : null)} onClick={() => setOpened(v.id)}>
              <span className="flex items-center gap-3 p-3.5">
                <Initials>{v.initials}</Initials>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{v.name}</span>
                  <span className="block truncate text-sm text-muted-foreground">
                    {v.what}, {v.room}
                  </span>
                </span>
                <span className="text-sm text-muted-foreground tabular-nums">{v.time}</span>
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4 shrink-0 text-muted-foreground">
                  <path d="M6 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </HoverLift>
          </li>
        ))}
      </ul>
      {thumb ? null : (
        <p role="status" className="mt-5 min-h-5 text-sm text-muted-foreground">
          {opened ? `Opened ${VISITS.find((v) => v.id === opened)?.name}'s visit.` : ""}
        </p>
      )}
    </Stage>
  )
}
