import * as React from "react"

import { MotionSlider, type MotionSliderProps } from "../slider-thumb"
import { createSpring, type SpringHandle } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Stage } from "./_harbor"

const hours = (n: number) => (n === 1 ? "1 hour" : `${n} hours`)

export default function Demo({ play, thumb, ...feel }: Partial<MotionSliderProps> & { play?: number; thumb?: boolean }) {
  const uid = React.useId()
  const [lead, setLead] = React.useState(24)
  const [held, setHeld] = React.useState(false)
  const latest = React.useRef(lead)
  latest.current = lead
  // Play is a hand: it takes hold, slides to another value and lets go. Played again mid-slide it turns back.
  const hand = React.useRef<SpringHandle | null>(null)
  const far = React.useRef(false)
  React.useEffect(() => () => hand.current?.stop(), [])
  usePlay(play, () => {
    if (!hand.current) hand.current = createSpring([latest.current], { stiffness: 170, damping: 26 }, ([v]) => setLead(Math.round(v)), { name: "hand", onRest: () => setHeld(false) })
    if (!hand.current.moving()) hand.current.jump([latest.current])
    far.current = !far.current
    setHeld(true)
    hand.current.to([far.current ? 6 : 24])
  })
  return (
    <Stage thumb={thumb} title="When reminders go out" hint="Drag the thumb, or focus it and use the arrow keys: it grows in your hand and the number stays under your finger.">
      <div className="rounded-card border border-border bg-card p-4 text-card-foreground">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor={`${uid}-lead`} className="text-sm font-medium">Text reminder</label>
          <p className="text-sm text-muted-foreground tabular-nums">{hours(lead)} before</p>
        </div>
        <div data-motion-trigger="" className="mt-9">
          <MotionSlider {...feel} id={`${uid}-lead`} min={1} max={48} value={lead} onValueChange={setLead} format={hours} pressed={held} />
        </div>
        <div aria-hidden="true" className="mt-1 flex justify-between text-xs text-muted-foreground tabular-nums">
          <span>1 hour</span>
          <span>2 days</span>
        </div>
        {thumb ? null : (
          <p className="mt-4 border-t border-border pt-4 text-sm text-muted-foreground">
            A visit at 09:40 on Thursday gets its text {lead >= 24 ? "on Wednesday" : "on Thursday"}, {hours(lead)} ahead.
          </p>
        )}
      </div>
    </Stage>
  )
}
