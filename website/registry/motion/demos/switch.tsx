import * as React from "react"

import { MotionSwitch, type MotionSwitchProps } from "../switch"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Stage } from "./_harbor"

const ROWS = [
  { id: "text", name: "Text reminders", line: "Sent the day before, at 10:00." },
  { id: "list", name: "Offer earlier times", line: "The waiting list hears when a slot opens." },
  { id: "late", name: "Late arrival notice", line: "Tell the clinician when someone checks in late." },
]

export default function Demo({ play, thumb, ...feel }: Partial<MotionSwitchProps> & { play?: number; thumb?: boolean }) {
  const uid = React.useId()
  const [on, setOn] = React.useState<Record<string, boolean>>({ text: false, list: true, late: false })
  // Play does what a finger does: holds the first switch for a moment, then lets go.
  const [held, setHeld] = React.useState(false)
  const release = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => release.current?.(), [])
  usePlay(play, () => {
    if (release.current) {
      // Played again while held: let go without switching.
      release.current()
      release.current = null
      setHeld(false)
      return
    }
    setHeld(true)
    release.current = after(110, () => {
      release.current = null
      setHeld(false)
      setOn((s) => ({ ...s, text: !s.text }))
    })
  })
  return (
    <Stage thumb={thumb} title="Reminders" hint="Flip a switch. Hold one down before you let go: the thumb widens toward where it is going.">
      <ul className="divide-y divide-border rounded-card border border-border bg-card text-card-foreground">
        {ROWS.map((row, i) => (
          <li key={row.id} className="flex items-center gap-4 p-4">
            <div className="min-w-0 flex-1">
              <p id={`${uid}-${row.id}`} className="text-sm font-medium">{row.name}</p>
              <p id={`${uid}-${row.id}-line`} className="mt-0.5 text-sm text-muted-foreground">{row.line}</p>
            </div>
            <div {...(i === 0 ? { "data-motion-trigger": "" } : null)} className="flex">
              <MotionSwitch
                {...feel}
                aria-labelledby={`${uid}-${row.id}`}
                aria-describedby={`${uid}-${row.id}-line`}
                checked={on[row.id]}
                pressed={i === 0 && held}
                onCheckedChange={(next) => setOn((s) => ({ ...s, [row.id]: next }))}
              />
            </div>
          </li>
        ))}
      </ul>
    </Stage>
  )
}
