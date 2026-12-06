"use client"

// designlang motion: Swipe actions.
// Written for the library; no third-party code.
// A row that slides aside to show what can be done with it. It follows the
// pointer sideways. Let go past a quarter of its width and it snaps open on
// its actions; drag on past 60% and the first action takes over the whole
// strip, and letting go there does it and closes the row. The snap is the
// kit's spring, held at the pointer's position while dragging and released
// at the pointer's speed, so there is no seam; a flick opens or closes it
// whatever the distance. Dragged the wrong way it resists.
// Swiping is never the only way. The actions are ordinary buttons that are
// always in the page: Tab to one and the row opens at once, with no motion,
// and closes again when focus leaves. On a touch screen the page still
// scrolls up and down over the row.
// With reduced motion the row still follows the pointer, since that is the
// person's own movement, and is open or closed at once when it is let go.

import * as React from "react"

import { cn } from "@/lib/utils"

import { rubber, useDrag, useSpring } from "./lib/motion"

export type SwipeAction = {
  id: string
  label: string
  /** A small icon above the label. */
  icon?: React.ReactNode
  onAction: () => void
}

export type SwipeActionsProps = {
  /** What can be done with the row. The first is the one a full swipe does. */
  actions: SwipeAction[]
  /** The row itself. */
  children: React.ReactNode
  /** Whether the actions are showing, when you hold the state yourself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** The spring's stiffness. Higher snaps quicker. */
  stiffness?: number
  /** The spring's damping. Lower overshoots more. */
  damping?: number
  /** The part of the row's width it must be dragged to snap open. */
  reveal?: number
  /** The part of the row's width past which letting go does the first action. */
  commit?: number
  /** The sideways speed, in pixels a millisecond, that counts as a flick. */
  velocity?: number
  /** The name of the group of actions for screen readers. */
  label?: string
  className?: string
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

export function SwipeActions({ actions, children, open, onOpenChange, stiffness = 439, damping = 35.6, reveal = 0.25, commit = 0.6, velocity = 0.5, label = "Actions", className }: SwipeActionsProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const front = React.useRef<HTMLDivElement>(null)
  const strip = React.useRef<HTMLDivElement>(null)
  const tray = React.useRef<HTMLDivElement>(null)
  const [own, setOwn] = React.useState(false)
  const shown = open === undefined ? own : open
  const live = React.useRef({ shown, commit, onOpenChange, controlled: open !== undefined })
  live.current = { shown, commit, onOpenChange, controlled: open !== undefined }

  // x is how far the row has slid, in pixels: 0 closed, negative to the left.
  const paint = React.useCallback(([x]: number[]) => {
    const el = front.current
    if (!el || !root.current) return
    el.style.translate = Math.abs(x) > 0.05 ? `${x.toFixed(2)}px 0` : ""
    // What is behind the row is only drawn while some of it can be seen.
    const behind = x < -0.5 ? "" : "0"
    if (strip.current) strip.current.style.opacity = behind
    if (tray.current) tray.current.style.opacity = behind
    root.current.toggleAttribute("data-armed", -x > root.current.offsetWidth * live.current.commit)
  }, [])
  const spring = useSpring([0], { stiffness, damping }, paint, { name: "snap" })

  // Where the row was last sent, so a change from outside is told apart from our own.
  const goal = React.useRef(shown)
  const width = () => strip.current?.offsetWidth || 0
  const send = (next: boolean, how: { velocity?: number; instant?: boolean } = {}) => {
    goal.current = next
    const x = next ? -width() : 0
    if (how.instant) spring.jump([x])
    else spring.to([x], how.velocity === undefined ? undefined : [how.velocity])
    if (next !== live.current.shown) {
      if (!live.current.controlled) setOwn(next)
      live.current.onOpenChange?.(next)
    }
  }
  useIsoEffect(() => {
    if (goal.current === shown) return
    goal.current = shown
    spring.to([shown ? -width() : 0])
  }, [shown, spring])

  const from = React.useRef(0)
  const byKeys = React.useRef(false)
  useDrag(front, {
    onStart: (event) => {
      if ((event.target as Element).closest("a, button, input, select, textarea")) return false
      spring.stop()
      from.current = spring.get()[0]
      front.current?.setAttribute("data-dragging", "")
    },
    onMove: (dx) => {
      const limit = root.current?.offsetWidth || 0
      const x = from.current + dx
      // To the right there is nothing to show: it resists.
      spring.jump([x > 0 ? rubber(x, 64) : Math.max(x, -limit)])
    },
    onEnd: (vx, _vy, dx) => {
      front.current?.removeAttribute("data-dragging")
      const x = -spring.get()[0]
      const row = root.current?.offsetWidth || 1
      const fast = Math.abs(vx) > velocity * 1000
      // A press that did not move closes an open row.
      if (Math.abs(dx) < 4 && !fast) return send(false)
      if (x > row * commit || (fast && vx < 0 && x > width())) {
        actions[0]?.onAction()
        return send(false, { velocity: vx })
      }
      const opens = fast ? vx < 0 : x > (live.current.shown ? width() / 2 : row * reveal)
      send(opens, { velocity: vx })
    },
  })

  return (
    <div ref={root} className={cn("group/swipe relative isolate overflow-hidden rounded-card", className)}>
      <div ref={tray} aria-hidden="true" style={{ opacity: 0 }} className="absolute inset-0 bg-primary" />
      <div
        ref={strip}
        role="group"
        aria-label={label}
        style={{ opacity: 0 }}
        className="absolute inset-y-0 right-0 flex"
        // Reached with Tab: open at once so the focused button can be seen, and close when focus leaves.
        onFocus={(event) => {
          if (!event.target.matches(":focus-visible")) return
          byKeys.current = true
          if (!goal.current) send(true, { instant: true })
        }}
        onBlur={(event) => {
          if (event.currentTarget.contains(event.relatedTarget)) return
          if (byKeys.current && goal.current) send(false, { instant: true })
          byKeys.current = false
        }}
      >
        {actions.map((action, i) => (
          <button
            key={action.id}
            type="button"
            onClick={(event) => {
              action.onAction()
              // Pressed with a pointer, the row has done its job and closes.
              if (!event.currentTarget.matches(":focus-visible")) send(false)
            }}
            className={cn(
              "grid w-18 cursor-pointer place-content-center justify-items-center gap-1 px-1 text-xs font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
              i === 0 ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground transition-opacity duration-100 ease-out group-data-armed/swipe:opacity-0 motion-reduce:transition-none"
            )}
          >
            {action.icon ? (
              <span aria-hidden="true" className={cn("grid size-5 place-items-center", i === 0 && "transition-[scale] duration-150 ease-out group-data-armed/swipe:scale-125 motion-reduce:transition-none")}>
                {action.icon}
              </span>
            ) : null}
            <span className="max-w-full truncate">{action.label}</span>
          </button>
        ))}
      </div>
      <div
        ref={front}
        data-motion-track=""
        className="relative cursor-grab touch-pan-y rounded-card border border-border bg-card text-card-foreground select-none data-dragging:cursor-grabbing"
      >
        {children}
      </div>
    </div>
  )
}
