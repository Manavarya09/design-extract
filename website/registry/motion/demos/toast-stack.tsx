import * as React from "react"

import { ToastStack, type StackToast, type ToastStackProps } from "../toast-stack"
import { usePlay } from "../../preview/motion-host"
import { BTN, Initials, Stage, VISITS } from "./_harbor"

const toastFor = (n: number): StackToast => {
  const v = VISITS[n % VISITS.length]
  return { id: `t${n}`, title: `${v.name} checked in`, description: `${v.what}, ${v.room}, ${v.time}` }
}

export default function Demo({ play, thumb, ...feel }: Partial<ToastStackProps> & { play?: number; thumb?: boolean }) {
  const [toasts, setToasts] = React.useState<StackToast[]>(() => [toastFor(0), toastFor(1)])
  const count = React.useRef(2)
  const add = () => setToasts((list) => [...list.slice(-4), toastFor(count.current++)])
  const dismiss = React.useCallback((id: string) => setToasts((list) => list.filter((t) => t.id !== id)), [])
  // Play adds a third toast, then takes it away again.
  usePlay(play, () => (toasts.length <= 2 ? add() : dismiss(toasts[toasts.length - 1].id)))
  const next = VISITS[count.current % VISITS.length]
  return (
    <Stage thumb={thumb} title="The front desk" hint="Check a few people in, then point at the pile of toasts, or Tab into it, to fan it out." zoom={1.45}>
      <div className="relative h-96 overflow-clip rounded-card border border-border bg-card text-card-foreground">
        <div className="flex items-baseline justify-between border-b border-border px-5 py-3.5">
          <p className="text-sm font-medium">Waiting room</p>
          <p className="text-sm text-muted-foreground">Next in</p>
        </div>
        <div className="flex items-center gap-3 px-5 py-3.5">
          <Initials>{next.initials}</Initials>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{next.name}</p>
            <p className="truncate text-sm text-muted-foreground">{next.what}, {next.time}</p>
          </div>
          <button type="button" data-motion-trigger="" className={BTN} onClick={add}>
            Check in
          </button>
        </div>
        <ToastStack {...feel} lifetime={0} toasts={toasts} onDismiss={dismiss} />
      </div>
    </Stage>
  )
}
