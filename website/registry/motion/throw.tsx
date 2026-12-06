"use client"

// designlang motion: Throw with momentum.
// Written for the library; no third-party code.
// A floating card that can be thrown. While it is dragged it follows the
// pointer; on release it keeps the speed it was let go at and glides, losing
// a fixed share of that speed every millisecond, to the place the kit's
// project() says a throw that fast ends. It stays inside its panel: dragged
// past an edge it rubber-bands, and a glide that reaches an edge is handed,
// at the speed it has, to a firm spring that brings it back to the edge. The
// glide is run on the kit's spring with so much damping that nothing is left
// of it but the coast, so slow motion reaches it and it can be caught
// mid-flight. Arrow keys throw it too. With reduced motion it follows the
// pointer and is where the throw would have ended at once.
//
// Place it with CSS inside a positioned panel (className="absolute top-3
// left-3"); it moves with translate from there and never leaves the panel.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clock, createSpring, project, rubber, useDrag, type Spring, type SpringHandle } from "./lib/motion"

/** For throwing it from code, at a speed in pixels a second. */
export type ThrowHandle = { throw(velocityX: number, velocityY: number): void }

export type ThrowProps = {
  /** The share of its speed it keeps each millisecond. 0.998 is a long glide, 0.99 a short one. */
  deceleration?: number
  /** Stiffness of the spring that returns it from past an edge. */
  stiffness?: number
  /** Damping of that spring. Lower bounces more off the edge. */
  damping?: number
  /** The gap it keeps from the panel's edges, in pixels. */
  inset?: number
  /** What it is, for screen readers. */
  label: string
  handle?: React.Ref<ThrowHandle>
  children: React.ReactNode
  className?: string
}

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const KEY_SPEED = 700
const BAND = 0.55

// A spring that only coasts: damped so heavily that what is left is the
// speed dying away at `rate` a millisecond.
function coast(rate: number): Spring {
  const decay = -1000 * Math.log(Math.min(Math.max(rate, 0.9), 0.9999))
  return { stiffness: decay * decay * 100, damping: decay * 100 }
}

export function Throw({ deceleration = 0.998, stiffness = 500, damping = 40, inset = 12, label, handle, children, className }: ThrowProps) {
  const uid = React.useId()
  const card = React.useRef<HTMLDivElement>(null)
  const live = React.useRef({ deceleration, stiffness, damping, inset })
  live.current = { deceleration, stiffness, damping, inset }
  const at = React.useRef([0, 0])
  const mode = React.useRef<("coast" | "edge")[]>(["coast", "coast"])
  const axes = React.useRef<SpringHandle[] | null>(null)

  // How far it may go each way from where CSS put it, and the panel's size.
  const room = () => {
    const el = card.current
    const panel = el?.offsetParent as HTMLElement | null
    if (!el || !panel) return { lo: [0, 0], hi: [0, 0], size: [320, 320] }
    const gap = live.current.inset
    const lo = [gap - el.offsetLeft, gap - el.offsetTop]
    const hi = [Math.max(panel.clientWidth - gap - el.offsetLeft - el.offsetWidth, lo[0]), Math.max(panel.clientHeight - gap - el.offsetTop - el.offsetHeight, lo[1])]
    return { lo, hi, size: [panel.clientWidth, panel.clientHeight] }
  }
  const clamp = (v: number, i: number, r = room()) => Math.min(Math.max(v, r.lo[i]), r.hi[i])

  if (!axes.current) {
    axes.current = [0, 1].map((i) =>
      createSpring(
        [0],
        () => (mode.current[i] === "coast" ? coast(live.current.deceleration) : { stiffness: live.current.stiffness, damping: live.current.damping }),
        ([v]) => {
          at.current[i] = v
          if (card.current) card.current.style.translate = `${at.current[0].toFixed(2)}px ${at.current[1].toFixed(2)}px`
          if (mode.current[i] !== "coast") return
          const edge = clamp(v, i)
          // The glide has reached an edge: the edge spring takes it from here, at the speed it has.
          if (edge !== v) {
            mode.current[i] = "edge"
            axes.current?.[i].to([edge])
          } else if (clock.flat === null && axes.current?.[i].moving() && Math.abs(axes.current[i].velocity()[0]) < 4) axes.current[i].stop()
        },
        { name: i ? "glide" : "throw" }
      )
    )
  }
  React.useEffect(() => () => axes.current?.forEach((a) => a.stop()), [])

  const send = (velocity: number[]) => {
    const r = room()
    velocity.forEach((v, i) => {
      const from = at.current[i]
      const inside = from >= r.lo[i] && from <= r.hi[i]
      mode.current[i] = inside ? "coast" : "edge"
      axes.current?.[i].to([inside ? from + project(v, live.current.deceleration) : clamp(from, i, r)], [v])
    })
  }
  React.useImperativeHandle(handle, () => ({ throw: (vx, vy) => send([vx, vy]) }))

  // A panel that changes size keeps a resting card inside it.
  React.useEffect(() => {
    const panel = card.current?.offsetParent
    if (typeof ResizeObserver === "undefined" || !panel) return
    const observer = new ResizeObserver(() => {
      if (card.current?.hasAttribute("data-dragging")) return
      axes.current?.forEach((a, i) => {
        if (!a.moving() && clamp(at.current[i], i) !== at.current[i]) a.jump([clamp(at.current[i], i)])
      })
    })
    observer.observe(panel)
    return () => observer.disconnect()
  }, [])

  // Where the pointer would be, had it dragged the card to where it is now.
  const origin = React.useRef([0, 0])
  useDrag(card, {
    onStart: () => {
      const r = room()
      origin.current = at.current.map((v, i) => {
        const edge = clamp(v, i, r)
        const over = Math.min(Math.abs(v - edge), r.size[i] * BAND * 0.9)
        return edge + (Math.sign(v - edge) * over * r.size[i]) / (BAND * (r.size[i] - over / BAND))
      })
      axes.current?.forEach((a) => a.stop())
      card.current?.setAttribute("data-dragging", "")
    },
    onMove: (dx, dy) => {
      const r = room()
      ;[dx, dy].forEach((d, i) => {
        const raw = origin.current[i] + d
        const edge = clamp(raw, i, r)
        axes.current?.[i].jump([edge + rubber(raw - edge, r.size[i], BAND)])
      })
    },
    onEnd: (vx, vy) => {
      card.current?.removeAttribute("data-dragging")
      send([vx, vy])
    },
  })

  return (
    <div
      ref={card}
      role="group"
      tabIndex={0}
      aria-label={label}
      aria-describedby={`${uid}-how`}
      data-motion-track=""
      onKeyDown={(event) => {
        const way = KEYS[event.key]
        if (!way) return
        event.preventDefault()
        send([way[0] * KEY_SPEED, way[1] * KEY_SPEED])
      }}
      className={cn(
        "z-10 cursor-grab touch-none select-none will-change-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-dragging:cursor-grabbing",
        className
      )}
    >
      {children}
      <span id={`${uid}-how`} className="sr-only">
        It can be dragged and thrown, or sent with the arrow keys, and stays inside its panel.
      </span>
    </div>
  )
}
