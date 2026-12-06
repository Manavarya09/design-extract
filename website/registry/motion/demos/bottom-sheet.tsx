import * as React from "react"

import { BottomSheet, type BottomSheetProps } from "../bottom-sheet"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS } from "./_harbor"

const SLOTS = [
  { time: "11:30", line: "Today, Room 1" },
  { time: "14:15", line: "Today, Room 3" },
  { time: "09:00", line: "Tomorrow, Room 1" },
]

export default function Demo({ play, thumb, ...feel }: Partial<BottomSheetProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  const [slot, setSlot] = React.useState<(typeof SLOTS)[number] | null>(null)
  usePlay(play, () => setOpen((o) => !o))
  const visit = VISITS[1]
  return (
    <Stage thumb={thumb} title="Move a visit" hint="Open the sheet, then drag it down by its header: let go early and it springs back, throw it and it leaves." zoom={1.35}>
      <div className="relative mx-auto h-[26rem] w-full max-w-80 overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between border-b border-border px-5 py-3.5">
          <p className="text-sm font-medium">Today</p>
          <p className="text-sm text-muted-foreground">6 visits</p>
        </div>
        <div className="p-5">
          <div className="flex items-center gap-3">
            <Initials>{visit.initials}</Initials>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{visit.name}</p>
              <p className="truncate text-sm text-muted-foreground">{visit.what}, {slot ? slot.time : visit.time}</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{slot ? `Moved to ${slot.time}. ${visit.name.split(" ")[0]} gets a text to say so.` : visit.note}</p>
          <button type="button" data-motion-trigger="" className={`${BTN} mt-5 w-full`} onClick={() => setOpen(true)}>
            Move visit
          </button>
        </div>
        <BottomSheet {...feel} open={open} onOpenChange={setOpen} title="Choose a new time">
          <ul className="grid gap-2">
            {SLOTS.map((s) => (
              <li key={s.time + s.line}>
                <button
                  type="button"
                  onClick={() => { setSlot(s); setOpen(false) }}
                  className="flex w-full cursor-pointer items-baseline justify-between gap-3 rounded-button border border-input bg-background px-3.5 py-2.5 text-left text-sm text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <span className="font-medium tabular-nums">{s.time}</span>
                  <span className="text-muted-foreground">{s.line}</span>
                </button>
              </li>
            ))}
          </ul>
        </BottomSheet>
      </div>
    </Stage>
  )
}
