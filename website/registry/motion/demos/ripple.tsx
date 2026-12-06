import * as React from "react"

import { Ripple, type RippleProps } from "../ripple"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Stage } from "./_harbor"

const QUIET = "border border-input bg-background text-foreground"

export default function Demo({ play, thumb, ...feel }: Partial<RippleProps> & { play?: number; thumb?: boolean }) {
  const [booked, setBooked] = React.useState(false)
  const [shown, setShown] = React.useState(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play is a press held for about half a second; a second Play lets go early.
  usePlay(play, () => {
    stop.current?.()
    if (shown) return setShown(false)
    setShown(true)
    stop.current = after(520, () => setShown(false))
  })
  return (
    <Stage thumb={thumb} title="A slot has opened" hint="Press a button in different places. Hold one down, then let go." zoom={1.45}>
      <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
        <p className="text-sm font-medium">Thursday, 14:20, Room 2</p>
        <p role="status" className="mt-1 text-sm text-muted-foreground">
          {booked ? "Booked for Jonas Nyberg. He gets a text." : "Jonas Nyberg is first on the waiting list."}
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Ripple {...feel} data-motion-trigger="" pressed={shown} className="w-36 grow sm:grow-0" onClick={() => setBooked((b) => !b)}>
            {booked ? "Undo booking" : "Book for Jonas"}
          </Ripple>
          <Ripple {...feel} className={`${QUIET} grow sm:grow-0`}>
            Skip to the next
          </Ripple>
        </div>
      </div>
    </Stage>
  )
}
