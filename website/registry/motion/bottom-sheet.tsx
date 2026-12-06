"use client"

// designlang motion: Bottom sheet.
// Written for the library; no third-party code.
// A sheet that rises from the bottom edge of the box it is in, over a scrim.
// One spring carries it: opening, closing and letting go after a drag are the
// same motion, so it can be turned round at any moment and keeps the speed a
// finger gave it. Dragging the header moves the sheet with the pointer; on
// release it closes if it was thrown down faster than 0.4 px/ms or pulled
// past a quarter of its height, and springs back otherwise. Pulled upward it
// resists. Closing uses the spring at twice the stiffness, so leaving takes
// about 70% of arriving. With reduced motion the sheet is there at once with
// a short fade, and gone at once.
//
// It fills its nearest positioned ancestor (give that overflow: clip). Pass
// className="fixed" to cover the screen instead.

import * as React from "react"

import { cn } from "@/lib/utils"

import { rubber, useDrag, useSpring } from "./lib/motion"

export type BottomSheetProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The sheet's name, shown as its heading. */
  title: string
  children?: React.ReactNode
  /** The spring's stiffness. Higher arrives sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** The share of its height the sheet must be pulled past to close on release. */
  threshold?: number
  /** The downward speed, in pixels a millisecond, that closes it whatever the distance. */
  velocity?: number
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])'

export function BottomSheet(props: BottomSheetProps) {
  const { open } = props
  // The sheet stays in the page until its spring has carried it out.
  const [mounted, setMounted] = React.useState(open)
  if (open && !mounted) setMounted(true)
  // A sheet that is open when the page loads is simply there.
  const still = React.useRef(open)
  React.useEffect(() => {
    still.current = false
  }, [])
  return mounted ? <Sheet {...props} still={still.current} onGone={() => setMounted(false)} /> : null
}

function Sheet({
  open,
  onOpenChange,
  title,
  children,
  stiffness = 439,
  damping = 42,
  threshold = 0.25,
  velocity = 0.4,
  className,
  still,
  onGone,
}: BottomSheetProps & { still: boolean; onGone: () => void }) {
  const id = React.useId()
  const scrim = React.useRef<HTMLDivElement>(null)
  const panel = React.useRef<HTMLDivElement>(null)
  const grip = React.useRef<HTMLDivElement>(null)
  const live = React.useRef({ open, onGone })
  live.current = { open, onGone }

  // p is how far out the sheet is: 0 open, 1 fully below the edge.
  const paint = React.useCallback(([p]: number[]) => {
    if (panel.current) panel.current.style.translate = `0 ${(p * 100).toFixed(3)}%`
    if (scrim.current) scrim.current.style.opacity = Math.min(Math.max(1 - p, 0), 1).toFixed(3)
  }, [])
  const spring = useSpring(
    [still ? 0 : 1],
    open ? { stiffness, damping } : { stiffness: stiffness * 2, damping: damping * Math.SQRT2 },
    paint,
    {
      name: "move",
      onRest: () => {
        if (!live.current.open) live.current.onGone()
      },
    }
  )

  // The speed a throw hands to the close, in sheet heights a second.
  const thrown = React.useRef(0)
  useIsoEffect(() => {
    paint(spring.get())
    if (open) spring.to([0])
    else spring.to([1], [thrown.current])
    thrown.current = 0
  }, [open, paint, spring])

  // Focus goes in when a person opens it and back to where it was on close.
  const opener = React.useRef<HTMLElement | null>(null)
  React.useEffect(() => {
    if (open) {
      if (!document.hasFocus()) return
      opener.current = document.activeElement as HTMLElement | null
      panel.current?.focus({ preventScroll: true })
      return
    }
    const back = opener.current
    opener.current = null
    const at = document.activeElement
    if (back && (!at || at === document.body || panel.current?.contains(at))) back.focus({ preventScroll: true })
  }, [open])

  React.useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return
      event.preventDefault()
      onOpenChange(false)
    }
    document.addEventListener("keydown", onKey)
    return () => document.removeEventListener("keydown", onKey)
  }, [open, onOpenChange])

  // Tab stays inside the sheet.
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key !== "Tab" || !panel.current) return
    const stops = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)]
    const at = document.activeElement
    if (!stops.length) event.preventDefault()
    else if (event.shiftKey && (at === stops[0] || at === panel.current)) {
      event.preventDefault()
      stops[stops.length - 1].focus({ preventScroll: true })
    } else if (!event.shiftKey && at === stops[stops.length - 1]) {
      event.preventDefault()
      stops[0].focus({ preventScroll: true })
    }
  }

  // Dragging by the header. The spring is held at the pointer's position, so
  // on release it sets off from there at the pointer's speed.
  const drag = React.useRef({ from: 0, height: 1 })
  useDrag(grip, {
    onStart: (event) => {
      if (!live.current.open || (event.target as Element).closest("button, a, input")) return false
      drag.current = { from: spring.get()[0], height: panel.current?.offsetHeight || 1 }
      spring.stop()
      grip.current?.setAttribute("data-dragging", "")
    },
    onMove: (_dx, dy) => {
      const { from, height } = drag.current
      const y = from * height + dy
      spring.jump([(y < 0 ? rubber(y, 64) : y) / height])
    },
    onEnd: (_vx, vy) => {
      grip.current?.removeAttribute("data-dragging")
      const { height } = drag.current
      const p = spring.get()[0]
      const speed = vy / height
      const close = vy > velocity * 1000 || (p > threshold && vy > -velocity * 1000)
      // Back up first, so a parent that keeps it open still gets its sheet back.
      spring.to([0], [speed])
      if (close) {
        thrown.current = speed
        onOpenChange(false)
      }
    },
  })

  return (
    <div
      data-state={open ? "open" : "closed"}
      className={cn(
        "absolute inset-0 z-10 flex items-end data-[state=closed]:pointer-events-none",
        "motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:ease-out motion-reduce:starting:opacity-0",
        className
      )}
    >
      <div ref={scrim} aria-hidden="true" onClick={() => onOpenChange(false)} style={{ opacity: still ? 1 : 0 }} className="absolute inset-0 bg-background/70" />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        tabIndex={-1}
        data-motion-track=""
        onKeyDown={onKeyDown}
        style={{ translate: still ? "0 0" : "0 100%" }}
        // The strip under the sheet covers the gap when a spring overshoots.
        className="relative w-full rounded-t-card border-t border-border bg-popover text-popover-foreground shadow-xl outline-none after:absolute after:inset-x-0 after:top-full after:h-24 after:bg-popover"
      >
        <div ref={grip} className="cursor-grab touch-none px-5 pt-2.5 pb-3 select-none data-dragging:cursor-grabbing">
          <div aria-hidden="true" className="mx-auto h-1 w-9 rounded-full bg-muted-foreground/40" />
          <div className="mt-3 flex items-center justify-between gap-3">
            <h2 id={`${id}-title`} className="min-w-0 truncate text-base font-pack-heading">
              {title}
            </h2>
            <button
              type="button"
              aria-label="Close"
              onClick={() => onOpenChange(false)}
              className="-mr-1.5 grid size-8 shrink-0 cursor-pointer place-items-center rounded-button text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
                <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
            </button>
          </div>
        </div>
        <div className="px-5 pb-5">{children}</div>
      </div>
    </div>
  )
}
