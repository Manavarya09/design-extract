import * as React from "react"

import { OptimisticAdd, type OptimisticAddProps, type OptimisticStatus } from "../optimistic-add"
import { after } from "../lib/motion"
import { usePlay } from "../../preview/motion-host"
import { BTN, BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

const WAITING = [
  { ...VISITS[3], line: "Consultation, before Friday" },
  { ...VISITS[4], line: "X-ray review, any time" },
  { ...VISITS[0], line: "Check-up, after 15:00" },
]
const NEW = { ...VISITS[5], line: "Check-up, any morning" }
const WORD: Record<OptimisticStatus, string> = { pending: "Saving", confirmed: "Saved", failed: "Not saved" }

export default function Demo({ play, thumb, ...feel }: Partial<OptimisticAddProps> & { play?: number; thumb?: boolean }) {
  const [status, setStatus] = React.useState<OptimisticStatus | null>(null)
  const [note, setNote] = React.useState("")
  const answer = React.useRef<(() => void) | null>(null)
  // The made-up server answers after 900ms: yes, or no when asked to fail.
  const add = (fails: boolean) => {
    answer.current?.()
    setNote("")
    setStatus("pending")
    answer.current = after(900, () => setStatus(fails ? "failed" : "confirmed"))
  }
  const remove = () => {
    answer.current?.()
    setStatus(null)
  }
  React.useEffect(() => () => answer.current?.(), [])
  usePlay(play, () => (status ? remove() : add(false)))

  const base = WAITING.slice(0, thumb ? 2 : 3)
  const people = status ? [...base, { ...NEW, status }] : base
  const items = people.map((p) => {
    const state = "status" in p ? p.status : undefined
    return {
      id: p.id,
      label: p.name,
      status: state,
      content: (
        <div className="flex items-center gap-3 rounded-card border border-border bg-card p-3.5 text-card-foreground">
          <Initials>{p.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{p.name}</p>
            <p className="truncate text-sm text-muted-foreground">{p.line}</p>
          </div>
          {state ? <p className="text-sm text-muted-foreground">{WORD[state]}</p> : null}
        </div>
      ),
    }
  })
  const footer = (
    <p className="min-h-5 px-1 pt-1 text-sm text-muted-foreground">
      {note || (people.length === 1 ? "1 person waiting" : `${people.length} people waiting`)}
    </p>
  )
  return (
    <Stage thumb={thumb} title="Waiting list" hint="Add Jonas: he is on the list before the server answers. Then try the save that fails." zoom={1.4}>
      <div className={thumb ? "min-h-[20rem]" : "min-h-[26rem]"}>
        <div data-motion-trigger="" className="mb-3 flex flex-wrap gap-2">
          <button type="button" className={`${BTN} min-w-40`} onClick={() => (status ? remove() : add(false))}>
            {status ? "Take him off" : "Add Jonas Nyberg"}
          </button>
          <button type="button" className={BTN_QUIET} onClick={() => add(true)}>
            Add, and fail
          </button>
        </div>
        <OptimisticAdd
          {...feel}
          items={items}
          footer={footer}
          label="Waiting list"
          onFailed={() => {
            setStatus(null)
            setNote("The save failed. Jonas Nyberg was not added.")
          }}
        />
      </div>
    </Stage>
  )
}
