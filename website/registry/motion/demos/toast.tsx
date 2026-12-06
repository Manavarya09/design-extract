import * as React from "react"

import { Toast, type ToastProps } from "../toast"
import { usePlay } from "../../preview/motion-host"
import { BTN_QUIET, Initials, Stage, VISITS } from "./_harbor"

export default function Demo({ play, thumb, ...feel }: Partial<ToastProps> & { play?: number; thumb?: boolean }) {
  const [open, setOpen] = React.useState(false)
  usePlay(play, () => setOpen((o) => !o))
  const visits = VISITS.slice(1, 3)
  return (
    <Stage thumb={thumb} title="Remind a patient" hint="Send a reminder. Dismiss the toast while it is still arriving and it turns round." zoom={1.45}>
      <div className="relative h-80 overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between border-b border-border px-5 py-3.5">
          <p className="text-sm font-medium">Tomorrow</p>
          <p className="text-sm text-muted-foreground">2 visits</p>
        </div>
        <ul className="divide-y divide-border">
          {visits.map((v, i) => (
            <li key={v.id} className="flex items-center gap-3 px-5 py-3.5">
              <Initials>{v.initials}</Initials>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{v.name}</p>
                <p className="truncate text-sm text-muted-foreground">{v.what}, {v.time}</p>
              </div>
              {i === 0 ? (
                <button type="button" data-motion-trigger="" className={BTN_QUIET} onClick={() => setOpen(true)}>
                  Remind
                </button>
              ) : (
                <span className="text-sm text-muted-foreground">Reminded</span>
              )}
            </li>
          ))}
        </ul>
        <Toast
          {...feel}
          open={open}
          onOpenChange={setOpen}
          title="Reminder sent"
          description={`${visits[0].name.split(" ")[0]} gets a text at 09:00.`}
          action={{ label: "Undo", onClick: () => setOpen(false) }}
        />
      </div>
    </Stage>
  )
}
