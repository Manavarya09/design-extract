import * as React from "react"

import { StreamingText, type StreamingTextProps } from "../streaming-text"
import { every } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS } from "./_harbor"

const SUMMARY =
  "Tomas came in for a filling on the lower left side. The tooth was numbed, the old filling was removed and a new one was placed and polished. He should avoid hard food until the evening. A check-up is due in six months, and he would like a text reminder."
// A few words at a time, the way a model's answer arrives.
const PARTS = SUMMARY.match(/(?:\S+\s*){1,4}/g) || [SUMMARY]

export default function Demo({ play, thumb, ...feel }: Partial<StreamingTextProps> & { play?: number; thumb?: boolean }) {
  const [count, setCount] = React.useState(0)
  const stop = React.useRef<(() => void) | null>(null)
  const visit = VISITS[1]

  const halt = () => {
    stop.current?.()
    stop.current = null
  }
  const clear = () => {
    halt()
    setCount(0)
  }
  const write = () => {
    halt()
    let n = 1
    setCount(1)
    stop.current = every(200, () => {
      n += 1
      setCount(n)
      if (n >= PARTS.length) halt()
    })
  }
  React.useEffect(() => halt, [])
  // On a card it writes the note again each time; on the page a second Play clears it.
  usePlay(play, () => (count === 0 || thumb ? write() : clear()))
  const done = count >= PARTS.length

  return (
    <Stage thumb={thumb} title="A note after the visit" hint="Press Write the note. It arrives a few words at a time, each piece with a short fade.">
      <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
        <div className="flex items-center gap-3">
          <Initials>{visit.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{visit.name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {visit.what}, {visit.time}, {visit.room}
            </p>
          </div>
        </div>
        {/* The finished note, unseen, holds the space so the card never grows. */}
        <div className="mt-4 grid border-t border-border pt-4 text-sm leading-relaxed">
          <p aria-hidden="true" className="invisible col-start-1 row-start-1">
            {SUMMARY}
          </p>
          {count === 0 ? <p className="col-start-1 row-start-1 text-muted-foreground">No note yet.</p> : null}
          <StreamingText {...feel} text={PARTS.slice(0, count).join("")} done={done} className="col-start-1 row-start-1" />
        </div>
        <div className="mt-5" data-motion-trigger="">
          <button type="button" className={BTN} onClick={count === 0 ? write : clear}>
            {count === 0 ? "Write the note" : "Clear the note"}
          </button>
        </div>
      </div>
    </Stage>
  )
}
