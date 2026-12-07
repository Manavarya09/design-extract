"use client"

// designlang motion: Dialog in and out.
// Written for the library; no third-party code.
// A modal on the browser's own <dialog>. It fades in and grows from just
// under full size, and leaves the same way, faster. The motion is CSS only:
// @starting-style gives the entrance, and "allow-discrete" on display and
// overlay keeps the dialog in the top layer until the exit has played. The
// scrim behind it fades on the same clock. Closing mid-entrance (or opening
// again mid-exit) turns the transition round from where it is.

import * as React from "react"

import { cn } from "@/lib/utils"

export type MotionDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The dialog's name, shown as its heading. */
  title: string
  children?: React.ReactNode
  /** Buttons, shown at the foot. */
  footer?: React.ReactNode
  /** Milliseconds to arrive. */
  duration?: number
  /** Milliseconds to leave. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. An ease-out: it should start fast. */
  easing?: string
  /** The size it grows from, where 1 is full size. Never 0. */
  scale?: number
  className?: string
}

export function MotionDialog({
  open,
  onOpenChange,
  title,
  children,
  footer,
  duration = 200,
  exitDuration = 150,
  easing = "cubic-bezier(0, 0, 0, 1)",
  scale = 0.95,
  className,
}: MotionDialogProps) {
  const ref = React.useRef<HTMLDialogElement>(null)
  const id = React.useId()

  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      data-motion-track=""
      onClose={() => onOpenChange(false)}
      // A press on the scrim lands on the dialog element itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false)
      }}
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--from": String(scale) } as React.CSSProperties}
      className={cn(
        "m-auto w-[min(26rem,calc(100vw-2rem))] rounded-card border border-border bg-popover p-0 text-popover-foreground shadow-xl outline-none",
        // Closed: where it leaves to, and how long leaving takes.
        "scale-(--from) opacity-0 transition-[opacity,scale,overlay,display] transition-discrete duration-(--out) ease-(--ease)",
        // Open: where it rests, and how long arriving takes.
        "open:scale-100 open:opacity-100 open:duration-(--in)",
        // Where it arrives from.
        "starting:open:scale-(--from) starting:open:opacity-0",
        // With reduced motion it fades and does not grow.
        "motion-reduce:scale-100 motion-reduce:starting:open:scale-100",
        "backdrop:bg-background/70 backdrop:opacity-0 backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete backdrop:duration-(--out) backdrop:ease-linear",
        "open:backdrop:opacity-100 open:backdrop:duration-(--in) starting:open:backdrop:opacity-0",
        className
      )}
    >
      <div className="p-6">
        <h2 id={`${id}-title`} className="text-lg font-pack-heading">
          {title}
        </h2>
        <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
        {footer ? <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div> : null}
      </div>
    </dialog>
  )
}
