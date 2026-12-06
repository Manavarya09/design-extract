"use client"

// designlang motion: Swap in place.
// Written for the library; no third-party code.
// One thing replaces another in the same slot: a button's label, an icon.
// Change swapKey and the old content fades out while the new fades in on top
// of it, both a little blurred mid-way, which hides the moment the two
// overlap. Nothing travels. The old content stays in the page until it has
// gone (the kit's usePresence); swap back mid-flight and each turns round
// from where it is. The slot is as wide as the wider of the two while they
// cross, so give it a fixed width if they differ. With reduced motion the
// content changes at once.

import * as React from "react"

import { cn } from "@/lib/utils"

import { usePresence } from "./lib/motion"

export type SwapInPlaceProps = {
  /** Names what is shown. When it changes, the content swaps. */
  swapKey: string
  children?: React.ReactNode
  /** Milliseconds for the new content to arrive. */
  duration?: number
  /** Milliseconds for the old content to go. Keep it under the arrival. */
  exitDuration?: number
  /** The curve, as CSS. */
  easing?: string
  /** Pixels of blur at the far end of the fade. 0 is a plain crossfade. */
  blur?: number
  className?: string
}

function Layer({ id, open, arrives, onGone, children }: { id: string; open: boolean; arrives: boolean; onGone: (id: string) => void; children: React.ReactNode }) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const { mounted, state } = usePresence(open, ref)
  // Decided once: what the page opens with never plays an entrance.
  const [fresh] = React.useState(arrives)
  React.useEffect(() => {
    if (!mounted) onGone(id)
  }, [mounted, id, onGone])
  if (!mounted) return null
  return (
    <span
      ref={ref}
      data-state={state}
      data-motion-track=""
      aria-hidden={open ? undefined : true}
      className={cn(
        "col-start-1 row-start-1 inline-flex items-center gap-[inherit] blur-[0px] transition-[opacity,filter] duration-(--in) ease-(--ease)",
        "data-[state=closed]:pointer-events-none data-[state=closed]:opacity-0 data-[state=closed]:blur-(--blur) data-[state=closed]:duration-(--out)",
        fresh && "starting:opacity-0 starting:blur-(--blur)",
        "motion-reduce:transition-none"
      )}
    >
      {children}
    </span>
  )
}

export function SwapInPlace({ swapKey, children, duration = 150, exitDuration = 100, easing = "ease-out", blur = 2, className }: SwapInPlaceProps) {
  const [, redraw] = React.useReducer((n: number) => n + 1, 0)
  // Everything still in the slot: what is shown, and what is on its way out.
  const cache = React.useRef(new Map<string, React.ReactNode>())
  cache.current.set(swapKey, children)
  const started = React.useRef(false)
  React.useEffect(() => {
    started.current = true
  }, [])
  const onGone = React.useCallback((id: string) => {
    cache.current.delete(id)
    redraw()
  }, [])
  return (
    <span
      style={{ "--in": `${duration}ms`, "--out": `${exitDuration}ms`, "--ease": easing, "--blur": `${blur}px` } as React.CSSProperties}
      className={cn("inline-grid place-items-center gap-2", className)}
    >
      {[...cache.current].map(([id, node]) => (
        <Layer key={id} id={id} open={id === swapKey} arrives={started.current} onGone={onGone}>
          {node}
        </Layer>
      ))}
    </span>
  )
}
