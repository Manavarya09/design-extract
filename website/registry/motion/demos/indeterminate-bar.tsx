import * as React from "react"

import { IndeterminateBar, type IndeterminateBarProps } from "../indeterminate-bar"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Stage } from "./_harbor"

const ROOMS = ["Room 1", "Room 2", "Room 3"]

export default function Demo({ play, thumb, ...feel }: Partial<IndeterminateBarProps> & { play?: number; thumb?: boolean }) {
  const [looking, setLooking] = React.useState(true)
  // On a card the bar simply runs.
  usePlay(play, () => {
    if (!thumb) setLooking((on) => !on)
  })

  return (
    <Stage thumb={thumb} title="Finding the next free time" hint="Nobody knows how long the rooms will take to answer, so the bar shows work, not an amount.">
      <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
        <p className="text-sm font-medium">{looking ? "Asking three rooms for their next free time" : "Stopped. Nothing was booked."}</p>
        <IndeterminateBar {...feel} active={looking} label="Finding the next free time" className="mt-3" />
        <ul className="mt-5 divide-y divide-border border-t border-border text-sm">
          {ROOMS.map((room) => (
            <li key={room} className="flex items-baseline justify-between gap-4 py-2.5">
              <span>{room}</span>
              <span className="text-muted-foreground">{looking ? "No answer yet" : "Not asked"}</span>
            </li>
          ))}
        </ul>
        <div className="mt-5" data-motion-trigger="">
          <button type="button" className={BTN_QUIET} onClick={() => setLooking((on) => !on)}>
            {looking ? "Stop looking" : "Look again"}
          </button>
        </div>
      </div>
    </Stage>
  )
}
