"use client"

// designlang motion: Snap back.
// Written for the library; no third-party code.
// Something that can be picked up but has nowhere else to go. It follows the
// pointer, more and more reluctantly the further it is pulled, and on release
// springs home from the speed it was let go at: flick it outward and it
// carries on a little before it turns. The spring is the kit's, held at the
// pointer while dragging, so the release has no seam, and it can be caught
// again mid-flight. An arrow key tugs it that way for as long as the key is
// down. With reduced motion it still follows the pointer, since that is the
// person's own movement, and is home at once on release.

import * as React from "react"

import { cn } from "@/lib/utils"

import { rubber, useDrag, useSpring } from "./lib/motion"

/** For driving it from code: a pull to a pointer offset, and a release at a speed (pixels a second). */
export type SnapBackHandle = { hold(x: number, y: number): void; release(velocityX?: number, velocityY?: number): void }

export type SnapBackProps = {
  /** The spring's stiffness. Higher comes home sooner. */
  stiffness?: number
  /** The spring's damping. Lower overshoots home more. */
  damping?: number
  /** The furthest it can be pulled from home, in pixels. */
  distance?: number
  /** What it is, for screen readers. */
  label: string
  handle?: React.Ref<SnapBackHandle>
  children: React.ReactNode
  className?: string
}

const KEYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }

export function SnapBack({ stiffness = 500, damping = 28, distance = 140, label, handle, children, className }: SnapBackProps) {
  const uid = React.useId()
  const card = React.useRef<HTMLDivElement>(null)
  const paint = React.useCallback(([x, y]: number[]) => {
    if (card.current) card.current.style.translate = `${x.toFixed(2)}px ${y.toFixed(2)}px`
  }, [])
  const spring = useSpring([0, 0], { stiffness, damping }, paint, { name: "snap" })

  // Where a pointer that has gone (x, y) puts the card: close behind at
  // first, never further than `distance`. `gain` is how much of the pointer's
  // speed the card has there.
  const limit = React.useRef(distance)
  limit.current = distance
  const pulled = (x: number, y: number) => {
    const far = Math.hypot(x, y)
    const gain = far ? rubber(far, limit.current, 1) / far : 1
    return { at: [x * gain, y * gain], gain }
  }
  // The pointer offset that would have put the card where it is now, so one caught mid-flight does not jump.
  const origin = React.useRef([0, 0])
  const gain = React.useRef(1)
  const hold = (x: number, y: number) => {
    const next = pulled(x, y)
    gain.current = next.gain
    spring.jump(next.at)
  }
  const release = (vx = 0, vy = 0) => spring.to([0, 0], [vx * gain.current, vy * gain.current])
  React.useImperativeHandle(handle, () => ({ hold, release }))

  useDrag(card, {
    onStart: () => {
      const [x, y] = spring.get()
      const far = Math.hypot(x, y)
      const raw = far ? (far * limit.current) / Math.max(limit.current - far, 1) / far : 1
      origin.current = [x * raw, y * raw]
      spring.stop()
      card.current?.setAttribute("data-dragging", "")
    },
    onMove: (dx, dy) => hold(origin.current[0] + dx, origin.current[1] + dy),
    onEnd: (vx, vy) => {
      card.current?.removeAttribute("data-dragging")
      release(vx, vy)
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
        // A tug, a third of the way out, for as long as the key is down.
        if (!event.repeat) spring.to([(way[0] * limit.current) / 3, (way[1] * limit.current) / 3])
      }}
      onKeyUp={(event) => {
        if (KEYS[event.key]) spring.to([0, 0])
      }}
      onBlur={() => {
        if (!card.current?.hasAttribute("data-dragging")) spring.to([0, 0])
      }}
      className={cn(
        "relative z-10 cursor-grab touch-none select-none will-change-transform focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-dragging:cursor-grabbing",
        className
      )}
    >
      {children}
      <span id={`${uid}-how`} className="sr-only">
        It can be dragged, or tugged with an arrow key, and returns to its place when let go.
      </span>
    </div>
  )
}
