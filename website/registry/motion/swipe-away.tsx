"use client"

// designlang motion: Swipe away.
// Written for the library; no third-party code.
// A toast you can push off the screen. It follows the pointer sideways,
// fading as it goes. Let go past 45 pixels, or flick it faster than 0.4
// px/ms, and it carries on that way at the speed it was given and is gone;
// let go sooner and it springs back. The spring is the kit's, held at the
// pointer's position while dragging, so the release has no seam. The Dismiss
// button sends it off the same way for the keyboard, and showing it again
// mid-flight brings it back from where it is. It arrives from below on a CSS
// transition. With reduced motion it still follows the pointer, since that
// is the person's own movement, but arrives with a fade and leaves at once.
//
// The region fills the bottom of its nearest positioned ancestor. Pass
// className="fixed" to pin it to the screen instead.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useDrag, useSpring } from "./lib/motion"

export type SwipeAwayProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  /** A second, quieter line. */
  description?: string
  /** The spring's stiffness. Higher is quicker. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more on the way back. */
  damping?: number
  /** Pixels it must be dragged past to leave on release. */
  threshold?: number
  /** The sideways speed, in pixels a millisecond, that sends it off whatever the distance. */
  velocity?: number
  /** The way it leaves when dismissed without a swipe. */
  side?: "left" | "right"
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function SwipeAway(props: SwipeAwayProps) {
  const { open, className } = props
  // The toast stays in the page until it has left the screen.
  const [mounted, setMounted] = React.useState(open)
  if (open && !mounted) setMounted(true)
  // A toast that is showing when the page loads is simply there.
  const still = React.useRef(open)
  React.useEffect(() => {
    still.current = false
  }, [])
  return (
    // The live region is always in the page, so what arrives in it is announced.
    <div role="status" aria-live="polite" className={cn("pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center p-4 sm:justify-end", className)}>
      {mounted ? <Toast {...props} still={still.current} onGone={() => setMounted(false)} /> : null}
    </div>
  )
}

function Toast({
  open,
  onOpenChange,
  title,
  description,
  stiffness = 439,
  damping = 36,
  threshold = 45,
  velocity = 0.4,
  side = "right",
  still,
  onGone,
}: SwipeAwayProps & { still: boolean; onGone: () => void }) {
  const card = React.useRef<HTMLDivElement>(null)
  const live = React.useRef({ open, onGone })
  live.current = { open, onGone }
  const width = () => card.current?.offsetWidth || 320

  // x is how far the toast is from its place, in pixels. It is clear at 90% of its width.
  const paint = React.useCallback(([x]: number[]) => {
    const el = card.current
    if (!el) return
    const gone = Math.abs(x) / (el.offsetWidth * 0.9 || 1)
    el.style.translate = `${x.toFixed(2)}px 0`
    el.style.opacity = Math.max(1 - gone, 0).toFixed(3)
    // Once it cannot be seen there is nothing left to wait for.
    if (gone >= 1 && !live.current.open) {
      spring.stop()
      live.current.onGone()
    }
  }, [])
  const spring = useSpring([0], { stiffness, damping }, paint, {
    name: "swipe",
    onRest: () => {
      if (!live.current.open) live.current.onGone()
    },
  })

  // The way and the speed a swipe hands to the exit.
  const thrown = React.useRef<{ way: number; speed: number } | null>(null)
  const first = React.useRef(true)
  useIsoEffect(() => {
    if (first.current) {
      first.current = false
      return
    }
    if (open) return spring.to([0])
    const way = thrown.current?.way ?? (side === "left" ? -1 : 1)
    // Dismissed without a swipe, the spring alone takes it off.
    const speed = Math.abs(thrown.current?.speed ?? 0)
    thrown.current = null
    spring.to([way * (width() + 32)], [way * speed])
  }, [open, side, spring])

  useDrag(card, {
    onStart: (event) => {
      if (!live.current.open || (event.target as Element).closest("button, a, input")) return false
      spring.stop()
      card.current?.setAttribute("data-dragging", "")
    },
    onMove: (dx) => spring.jump([dx]),
    onEnd: (vx) => {
      card.current?.removeAttribute("data-dragging")
      const x = spring.get()[0]
      const fast = Math.abs(vx) > velocity * 1000
      // Back first, so a parent that keeps it open still gets its toast back.
      spring.to([0], [vx])
      if (!fast && Math.abs(x) <= threshold) return
      thrown.current = { way: (fast ? vx : x) < 0 ? -1 : 1, speed: vx }
      onOpenChange(false)
    },
  })

  return (
    <div
      className={cn(
        "pointer-events-auto w-full max-w-88 transition-[translate,opacity] duration-400 ease-[ease]",
        // It arrives from its own height below; with reduced motion it fades in place.
        !still && "starting:translate-y-full starting:opacity-0 motion-reduce:transition-opacity motion-reduce:duration-150 motion-reduce:starting:translate-y-0!"
      )}
    >
      <div
        ref={card}
        data-motion-track=""
        className="flex cursor-grab touch-pan-y items-center gap-3 rounded-card border border-border bg-popover py-3 pr-2 pl-3.5 text-popover-foreground shadow-lg select-none data-dragging:cursor-grabbing"
      >
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium">{title}</p>
          {description ? <p className="text-muted-foreground">{description}</p> : null}
        </div>
        <button
          type="button"
          aria-label="Dismiss"
          onClick={() => onOpenChange(false)}
          className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-button text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <svg viewBox="0 0 16 16" aria-hidden="true" className="size-4">
            <path d="M4 4l8 8M12 4l-8 8" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  )
}
