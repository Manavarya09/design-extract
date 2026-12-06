import * as React from "react"

import { Stagger, type StaggerProps } from "../stagger"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<StaggerProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  usePlay(play, () => setOpen((o) => !o))
  const id = React.useId()
  const waiting = VISITS.slice(1, 6)
  return (
    <Stage thumb={thumb} title="The waiting list" hint={`Press Show. The rows arrive one after another, ${feel.stagger ?? 40}ms apart, and leave together.`}>
      <div className="min-h-[21.5rem]">
        <div className="rounded-card border border-border bg-card text-card-foreground">
          <div className="flex items-center justify-between gap-4 p-4">
            <div className="min-w-0">
              <p className="text-sm font-medium">Waiting list</p>
              <p className="truncate text-sm text-muted-foreground">{waiting.length} people want an earlier time</p>
            </div>
            {thumb ? null : (
              <button type="button" data-motion-trigger="" aria-expanded={open} aria-controls={id} className={`${BTN_QUIET} min-w-20 shrink-0`} onClick={() => setOpen((o) => !o)}>
                {open ? "Hide" : "Show"}
              </button>
            )}
          </div>
          <div id={id}>
            <Stagger {...feel} show={open} itemClassName="flex items-center gap-3 border-t border-border px-4 py-2.5">
              {waiting.map((v) => (
                <React.Fragment key={v.id}>
                  <Initials className="size-8">{v.initials}</Initials>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{v.name}</span>
                  <span className="shrink-0 text-sm text-muted-foreground tabular-nums">
                    {v.what}, {v.time}
                  </span>
                </React.Fragment>
              ))}
            </Stagger>
          </div>
        </div>
      </div>
    </Stage>
  )
}
