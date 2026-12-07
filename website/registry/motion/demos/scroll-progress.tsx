import * as React from "react"

import { ScrollProgress, type ScrollProgressProps } from "../scroll-progress"
import { onFrame, prefersReducedMotion } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { Stage } from "./_harbor"

const SCROLL_MS = 1400
const PARTS = [
  { head: "The first hours", text: "The numbness wears off in two to three hours. Until it has, do not eat anything you need to chew, and take care with hot drinks: you would not feel a burn." },
  { head: "The first day", text: "The tooth may be sensitive to cold and to pressure. That is usual and fades within a few days. Paracetamol or ibuprofen, taken as the packet says, is enough for most people." },
  { head: "Eating", text: "A white filling is hard as soon as you leave the room. A silver one takes a day to reach full strength, so chew on the other side until tomorrow." },
  { head: "When to call us", text: "Call the clinic if the bite feels high once the numbness has gone, if the tooth aches without being touched, or if it is no better after two weeks. A high bite takes five minutes to put right." },
  { head: "Your next visit", text: "Your check-up is due in six months. We will send a text two weeks before, with a link to choose the time." },
]

export default function Demo({ play, thumb, ...feel }: Partial<ScrollProgressProps> & { play?: number; thumb?: boolean }) {
  const panel = React.useRef<HTMLDivElement>(null)
  const down = React.useRef(false)
  const stop = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stop.current?.(), [])
  // Play scrolls the panel itself: to the end of the note, and the next time back to the top.
  usePlay(play, () => {
    const el = panel.current
    if (!el) return
    stop.current?.()
    down.current = !down.current
    const from = el.scrollTop
    const to = down.current ? el.scrollHeight - el.clientHeight : 0
    if (prefersReducedMotion()) {
      el.scrollTop = to
      return
    }
    let t = 0
    stop.current = onFrame((dt) => {
      t = Math.min(t + dt / (SCROLL_MS / 1000), 1)
      el.scrollTop = from + (to - from) * (t * t * (3 - 2 * t))
      if (t >= 1) stop.current?.()
    })
  })
  return (
    <Stage thumb={thumb} title="Sent after the visit" hint="Scroll the note. The bar along its top edge is as long as the part you have read." zoom={1.4}>
      <div data-motion-trigger="" className="overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between gap-4 border-b border-border px-5 py-3">
          <h3 className="text-sm font-medium">After a filling</h3>
          <p className="truncate text-sm text-muted-foreground">For Tomas Brandt</p>
        </div>
        <ScrollProgress {...feel} scrollRef={panel} label="After a filling" className="h-64">
          <article className="px-5 pb-5 text-sm">
            {PARTS.map((part) => (
              <section key={part.head} className="pt-4">
                <h4 className="font-medium">{part.head}</h4>
                <p className="mt-1 text-muted-foreground">{part.text}</p>
              </section>
            ))}
          </article>
        </ScrollProgress>
      </div>
    </Stage>
  )
}
