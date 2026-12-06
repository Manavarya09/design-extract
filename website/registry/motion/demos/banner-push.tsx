import * as React from "react"

import { BannerPush, type BannerPushProps } from "../banner-push"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<BannerPushProps> & { play?: number; thumb?: boolean }) {
  const [late, setLate] = React.useState(false)
  const trigger = React.useRef<HTMLButtonElement>(null)
  usePlay(play, () => setLate((o) => !o))
  return (
    <Stage thumb={thumb} title="Running late" hint="Mark the room as late, and change your mind before the banner has finished opening." zoom={1.45}>
      <div className="h-96 overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="relative z-20 flex items-center justify-between gap-3 border-b border-border bg-card py-2.5 pr-2.5 pl-5">
          <p className="text-sm font-medium">Room 2, Thursday</p>
          <button ref={trigger} type="button" data-motion-trigger="" aria-pressed={late} className={`${BTN_QUIET} h-8 px-3`} onClick={() => setLate((o) => !o)}>
            {late ? "Back on time" : "Running late"}
          </button>
        </div>
        <BannerPush
          {...feel}
          open={late}
          banner={
            <div className="flex items-center gap-3 border-b border-border bg-accent py-2 pr-2.5 pl-5 text-sm text-accent-foreground">
              <p className="min-w-0 flex-1">Room 2 is running 20 minutes late. Patients have been sent a text.</p>
              <button
                type="button"
                aria-label="Dismiss"
                onClick={() => { trigger.current?.focus({ preventScroll: true }); setLate(false) }}
                className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-button focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                  <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
              </button>
            </div>
          }
        >
          <ul className="divide-y divide-border">
            {VISITS.map((v) => (
              <li key={v.id} className="flex items-baseline justify-between gap-4 px-5 py-3 text-sm">
                <span className="min-w-0 truncate">
                  {v.name}
                  <span className="text-muted-foreground">, {v.what.toLowerCase()}</span>
                </span>
                <span className="shrink-0 text-muted-foreground tabular-nums">{v.time}</span>
              </li>
            ))}
          </ul>
        </BannerPush>
      </div>
    </Stage>
  )
}
