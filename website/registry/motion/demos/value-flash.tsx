import * as React from "react"

import { ValueFlash, type ValueFlashProps } from "../value-flash"
import { usePlay } from "../../preview/motion-host"
import { BTN, Stage } from "./_harbor"

// The waiting room, a few minutes apart: people waiting and the longest wait, per room.
const ROOMS = ["Room 1", "Room 2", "Room 3"]
const MOMENTS: { rows: [number, number][]; what: string }[] = [
  { rows: [[2, 8], [4, 21], [1, 3]], what: "A few minutes pass, and one more person arrives for Room 1." },
  { rows: [[2, 8], [5, 21], [1, 3]], what: "One more person is waiting for Room 2." },
  { rows: [[1, 5], [5, 21], [1, 3]], what: "A visit started in Room 1." },
  { rows: [[1, 5], [4, 16], [1, 3]], what: "A visit started in Room 2." },
]
const CELL = "px-3 py-2.5 tabular-nums"

export default function Demo({ play, thumb, ...feel }: Partial<ValueFlashProps> & { play?: number; thumb?: boolean }) {
  const [step, setStep] = React.useState(0)
  const next = () => setStep((n) => n + 1)
  usePlay(play, next)
  const moment = MOMENTS[step % MOMENTS.length]

  return (
    <Stage thumb={thumb} title="The waiting room, live" hint="Press the button. The cells that changed are tinted at once and the tint fades; the others stay still.">
      <div className="overflow-hidden rounded-card border border-border bg-card text-card-foreground">
        <table className="w-full border-collapse text-sm">
          <caption className="sr-only">People waiting and the longest wait, by room</caption>
          <thead>
            <tr className="border-b border-border text-muted-foreground">
              <th scope="col" className="px-5 py-3 text-left font-medium">Room</th>
              <th scope="col" className="px-3 py-3 text-right font-medium">Waiting</th>
              <th scope="col" className="py-3 pr-5 pl-3 text-right font-medium">Longest wait</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {ROOMS.map((room, i) => (
              <tr key={room}>
                <th scope="row" className="px-5 py-2.5 text-left font-medium">{room}</th>
                <td className="p-0">
                  <ValueFlash {...feel} value={moment.rows[i][0]} className={CELL} />
                </td>
                <td className="p-0">
                  <ValueFlash {...feel} value={moment.rows[i][1]} className={`${CELL} pr-5`}>
                    {moment.rows[i][1]} min
                  </ValueFlash>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border p-5">
          <div data-motion-trigger="">
            <button type="button" className={BTN} onClick={next}>
              Next change
            </button>
          </div>
          <p role="status" className="min-w-0 flex-1 basis-48 text-sm text-muted-foreground">
            {step === 0 ? "Nothing has changed yet." : moment.what}
          </p>
        </div>
      </div>
    </Stage>
  )
}
