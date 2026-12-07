import * as React from "react"

import { Spinner, type SpinnerProps } from "../spinner"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage } from "./_harbor"

const REQUESTS = [
  { id: "diary", ask: "Free slots this week", from: "The diary, 0.08 seconds", ms: 80, answer: "7 slots" },
  { id: "insurer", ask: "Cover for a filling", from: "The insurer, about 2 seconds", ms: 2000, answer: "Covered in full" },
]
type State = "idle" | "asking" | "answered"

export default function Demo({ play, thumb, ...feel }: Partial<SpinnerProps> & { play?: number; thumb?: boolean }) {
  const [states, setStates] = React.useState<State[]>(["idle", "idle"])
  const timers = React.useRef<(() => void)[]>([])
  const stop = () => {
    for (const cancel of timers.current) cancel()
    timers.current = []
  }
  const answer = () => {
    stop()
    setStates(["answered", "answered"])
  }
  const ask = () => {
    stop()
    setStates(["asking", "asking"])
    timers.current = REQUESTS.map((r, i) => after(r.ms, () => setStates((s) => s.map((v, j) => (j === i ? "answered" : v)))))
  }
  React.useEffect(() => stop, [])
  const busy = states.includes("asking")
  usePlay(play, () => (busy ? answer() : ask()))

  return (
    <Stage thumb={thumb} title="Before you book" hint="Press Ask both. The quick answer never shows a spinner; the slow one gets it after a short wait.">
      <div className="rounded-card border border-border bg-card p-5 text-card-foreground">
        <ul className="divide-y divide-border border-b border-border">
          {REQUESTS.map((r, i) => (
            <li key={r.id} className="flex items-center gap-4 py-3 first:pt-0">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium">{r.ask}</p>
                <p className="text-sm text-muted-foreground">{r.from}</p>
              </div>
              <div className="grid shrink-0 items-center justify-items-end text-sm">
                <Spinner {...feel} loading={states[i] === "asking"} label={`Asking: ${r.ask}`} className="col-start-1 row-start-1" {...(i === 1 ? { "data-motion-track": "" } : null)} />
                {states[i] === "asking" ? null : (
                  <p className={states[i] === "answered" ? "col-start-1 row-start-1 font-medium" : "col-start-1 row-start-1 text-muted-foreground"}>
                    {states[i] === "answered" ? r.answer : "Not asked"}
                  </p>
                )}
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-5" data-motion-trigger="">
          <button type="button" className={BTN} onClick={ask}>
            Ask both
          </button>
        </div>
      </div>
    </Stage>
  )
}
