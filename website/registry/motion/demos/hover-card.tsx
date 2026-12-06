import * as React from "react"

import { cn } from "@/lib/utils"

import { HoverCard, type HoverCardProps } from "../hover-card"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<HoverCardProps> & { play?: number; thumb?: boolean }) {
  // Play shows the first card for a moment.
  const [shown, setShown] = React.useState(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  usePlay(play, () => {
    stop.current?.()
    stop.current = null
    if (shown) return setShown(false)
    setShown(true)
    stop.current = after(1500, () => setShown(false))
  })
  return (
    <Stage thumb={thumb} title="Who is coming in" hint="Rest the pointer on a name: a pause brings the patient&apos;s card, and it waits while you move into it.">
      <ul className={cn("divide-y divide-border rounded-card border border-border bg-card text-sm text-card-foreground", thumb && "mb-10")}>
        {VISITS.slice(0, thumb ? 4 : 5).map((v, i) => (
          <li key={v.id} className="flex items-baseline gap-4 px-4 py-3">
            <span className="text-muted-foreground tabular-nums">{v.time}</span>
            <span className="min-w-0 flex-1">
              <span className="inline-block" {...(i === 0 ? { "data-motion-trigger": "" } : null)}>
                <HoverCard {...feel} label={v.name} cardLabel={`About ${v.name}`} open={i === 0 && shown ? true : undefined}>
                  <div className="flex items-center gap-3">
                    <Initials>{v.initials}</Initials>
                    <div className="min-w-0">
                      <p className="truncate font-medium">{v.name}</p>
                      <p className="truncate text-muted-foreground">Today at {v.time}</p>
                    </div>
                  </div>
                  <p className="mt-3 leading-relaxed text-muted-foreground">{v.note}</p>
                  <div className="mt-3 flex items-center justify-between gap-3 border-t border-border pt-3">
                    <span className="min-w-0 truncate text-muted-foreground">
                      {v.what}, {v.room}
                    </span>
                    <button type="button" className={cn(BTN_QUIET, "h-8 shrink-0 px-3 whitespace-nowrap")}>
                      Open record
                    </button>
                  </div>
                </HoverCard>
              </span>
            </span>
            <span className="text-muted-foreground">{v.room}</span>
          </li>
        ))}
      </ul>
    </Stage>
  )
}
