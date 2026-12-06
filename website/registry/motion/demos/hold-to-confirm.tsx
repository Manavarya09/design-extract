import * as React from "react"

import { HoldToConfirm, type HoldToConfirmProps } from "../hold-to-confirm"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<HoldToConfirmProps> & { play?: number; thumb?: boolean }) {
  const [cancelled, setCancelled] = React.useState(false)
  const [shown, setShown] = React.useState(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play holds the button until it confirms; a second Play mid-hold lets go early.
  usePlay(play, () => {
    stop.current?.()
    setShown((s) => !s)
  })
  const visit = VISITS[1]
  return (
    <Stage thumb={thumb} title="Cancel a visit" hint="Press the button and keep holding. Let go early and nothing happens." zoom={1.4}>
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p role="status" className="truncate text-sm text-muted-foreground">
              {cancelled ? `Cancelled. The ${visit.time} slot is open again.` : `${visit.what}, ${visit.time}, ${visit.room}`}
            </p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-border pt-4">
          <HoldToConfirm
            {...feel}
            data-motion-trigger=""
            className="w-40"
            held={shown || undefined}
            confirmed={cancelled ? "Cancelled" : "Restored"}
            onConfirm={() => {
              setCancelled((c) => !c)
              stop.current?.()
              stop.current = after(350, () => setShown(false))
            }}
          >
            {cancelled ? "Hold to restore" : "Hold to cancel"}
          </HoldToConfirm>
          <p className="text-sm text-muted-foreground">{cancelled ? "The waiting list has been told." : "The patient gets a text."}</p>
        </div>
      </div>
    </Stage>
  )
}
