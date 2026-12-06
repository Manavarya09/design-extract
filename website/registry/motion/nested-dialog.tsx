"use client"

// designlang motion: Nested dialog.
// Written for the library; no third-party code.
// A dialog that steps back when another opens from inside it: it shrinks a
// little, moves up, and is dimmed by the new dialog's scrim, so the two read
// as a stack. When the second closes it steps forward again, faster. Each
// dialog is the browser's own <dialog>; one opened inside another tells its
// parent through React context, and the parent's panel answers with a CSS
// transition on scale and translate, which turns round mid-flight. The
// dialog's own entrance and exit are a fade from 95%, as in the plain
// dialog. With reduced motion nothing moves: the first dialog is only dimmed.

import * as React from "react"

import { cn } from "@/lib/utils"

export type NestedDialogProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The dialog's name, shown as its heading. */
  title: string
  /** The body. Put the next NestedDialog in here too. */
  children?: React.ReactNode
  /** Buttons, shown at the foot. */
  footer?: React.ReactNode
  /** False shows it in the page where it is written, without a scrim or a focus trap. */
  modal?: boolean
  /** Milliseconds to step back when a dialog opens over it. */
  duration?: number
  /** Milliseconds to step forward again. Keep it under the step back. */
  exitDuration?: number
  /** The curve of the step, as CSS. */
  easing?: string
  /** The size it steps back to, where 1 is full size. */
  scale?: number
  /** Pixels it moves up as it steps back. */
  distance?: number
  className?: string
}

// How a dialog hears that one of its own has opened over it.
const Stack = React.createContext<((delta: number) => void) | null>(null)

export function NestedDialog({
  open,
  onOpenChange,
  title,
  children,
  footer,
  modal = true,
  duration = 250,
  exitDuration = 200,
  easing = "cubic-bezier(0.2, 0, 0, 1)",
  scale = 0.96,
  distance = 16,
  className,
}: NestedDialogProps) {
  const ref = React.useRef<HTMLDialogElement>(null)
  const id = React.useId()
  const parent = React.useContext(Stack)
  const [above, setAbove] = React.useState(0)
  const count = React.useCallback((delta: number) => setAbove((n) => n + delta), [])

  React.useEffect(() => {
    const el = ref.current
    if (!el || !modal) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open, modal])

  // Tell the dialog this one was opened from.
  React.useEffect(() => {
    if (!open || !parent) return
    parent(1)
    return () => parent(-1)
  }, [open, parent])

  return (
    <dialog
      ref={ref}
      open={modal ? undefined : open}
      aria-labelledby={`${id}-title`}
      data-nested={parent ? "" : undefined}
      onClose={() => onOpenChange(false)}
      // A press on the scrim lands on the dialog element itself.
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false)
      }}
      className={cn(
        "overflow-visible border-0 bg-transparent p-0 text-popover-foreground outline-none",
        // The dialog's own entrance and exit: a fade from 95%, the exit shorter.
        "scale-95 opacity-0 transition-[opacity,scale,overlay,display] transition-discrete duration-150 ease-[cubic-bezier(0,0,0,1)]",
        "open:scale-100 open:opacity-100 open:duration-200 motion-reduce:scale-100",
        // Written into the page it has no entrance: it is simply there.
        modal ? "m-auto w-[min(26rem,calc(100vw-2rem))] max-w-none starting:open:scale-95 starting:open:opacity-0 motion-reduce:starting:open:scale-100" : "static mx-auto w-full max-w-[26rem]",
        // Its scrim. Over another dialog it is lighter, so the page is not darkened twice.
        "backdrop:bg-background/70 backdrop:opacity-0 backdrop:transition-[opacity,overlay,display] backdrop:transition-discrete backdrop:duration-150 backdrop:ease-linear",
        "data-nested:backdrop:bg-background/50 open:backdrop:opacity-100 open:backdrop:duration-200 starting:open:backdrop:opacity-0",
        className
      )}
    >
      <div
        data-covered={above > 0 ? "" : undefined}
        data-motion-track=""
        style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--back": String(scale), "--up": `${-distance}px` } as React.CSSProperties}
        className={cn(
          "rounded-card border border-border bg-popover p-6 shadow-xl",
          // At the front: where it rests, and how long stepping forward takes.
          "[translate:0_0] scale-100 transition-[scale,translate] duration-(--out) ease-(--ease)",
          // Covered: stepped back and up, and how long that takes.
          "data-covered:[translate:0_var(--up)] data-covered:scale-(--back) data-covered:duration-(--in)",
          "motion-reduce:transition-none motion-reduce:data-covered:[translate:0_0] motion-reduce:data-covered:scale-100"
        )}
      >
        <h2 id={`${id}-title`} className="text-lg font-pack-heading">
          {title}
        </h2>
        <Stack.Provider value={count}>
          <div className="mt-2 text-sm leading-relaxed text-muted-foreground">{children}</div>
          {footer ? <div className="mt-6 flex flex-wrap justify-end gap-2">{footer}</div> : null}
        </Stack.Provider>
      </div>
    </dialog>
  )
}
