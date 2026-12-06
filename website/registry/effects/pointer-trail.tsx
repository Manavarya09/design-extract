"use client"

// designlang effects: Pointer trail.
// Written for the library; no third-party code.
// Inside its area the pointer leaves a trail: dots that shrink and fade, a
// ribbon that tapers to nothing, or grid squares that light and go out. One
// canvas lies over the content and never takes a click; its loop sleeps
// whenever the trail is empty.

import * as React from "react"

import { cn } from "@/lib/utils"

import { rgba, useCanvas, useReducedMotion } from "./lib/fx"

export type PointerTrailProps = {
  /** What the pointer leaves behind. */
  shape?: "dots" | "ribbon" | "squares"
  /** Colour of the trail at the pointer. Any CSS colour. */
  color?: string
  /** Colour the trail turns as it ages; the same as `color` keeps it one colour. */
  colorTo?: string
  /** A soft light around the trail, from 0 (none) to 1. */
  glow?: number
  /** Dot size, or the ribbon's width at the pointer, in pixels. */
  size?: number
  /** How long a mark lasts, in seconds; a longer life is a longer trail. */
  length?: number
  /** Size of a square, in pixels. Only for "squares". */
  grid?: number
  /** Trace a slow figure of eight until the pointer first moves, so there is something to see. */
  idle?: boolean
  className?: string
  children?: React.ReactNode
}

type Mark = { x: number; y: number; born: number }

export function PointerTrail({
  shape = "ribbon",
  color = "var(--primary)",
  colorTo = "var(--ring)",
  glow = 0.6,
  size = 14,
  length = 0.8,
  grid = 28,
  idle = false,
  className,
  children,
}: PointerTrailProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const marks = React.useRef<Mark[]>([])
  const cells = React.useRef(new Map<string, { col: number; row: number; born: number }>())
  const last = React.useRef<{ x: number; y: number } | null>(null)
  const [awake, setAwake] = React.useState(false)
  const [touched, setTouched] = React.useState(false)
  const idling = idle && !touched && !reduced
  const life = Math.max(length, 0.1)

  // A new shape starts with a clean sheet.
  React.useEffect(() => {
    marks.current = []
    cells.current.clear()
    last.current = null
  }, [shape, grid])

  // Records the pointer at (x, y), filling in the stretch since the last
  // place so a fast move leaves no holes.
  const record = React.useCallback(
    (x: number, y: number) => {
      const now = performance.now() / 1000
      const from = last.current || { x, y }
      const distance = Math.hypot(x - from.x, y - from.y)
      if (shape === "squares") {
        const cell = Math.max(grid, 6)
        const steps = Math.max(1, Math.ceil(distance / (cell / 2)))
        for (let i = 1; i <= steps; i++) {
          const col = Math.floor((from.x + ((x - from.x) * i) / steps) / cell)
          const row = Math.floor((from.y + ((y - from.y) * i) / steps) / cell)
          cells.current.set(`${col}:${row}`, { col, row, born: now })
        }
        last.current = { x, y }
        return
      }
      const spacing = shape === "dots" ? Math.max(size * 0.7, 4) : 5
      if (last.current && distance < spacing) return
      const steps = shape === "dots" ? Math.min(Math.floor(distance / spacing) || 1, 40) : 1
      for (let i = 1; i <= steps; i++) {
        marks.current.push({ x: from.x + ((x - from.x) * i) / steps, y: from.y + ((y - from.y) * i) / steps, born: now })
      }
      if (marks.current.length > 600) marks.current.splice(0, marks.current.length - 600)
      last.current = { x, y }
    },
    [shape, size, grid]
  )

  useCanvas(
    canvas,
    {
      paused: !(awake || idling),
      frame(stage, time) {
        const { ctx, width, height } = stage
        ctx.clearRect(0, 0, width, height)
        if (stage.still) return
        const now = performance.now() / 1000
        if (idling) {
          // A figure of eight, a little off-centre so it clears a heading.
          const a = time * 0.9
          record(width / 2 + Math.sin(a) * width * 0.34, height / 2 + Math.sin(a * 2) * Math.min(height * 0.26, width * 0.2))
        }
        const ink = stage.color(color)
        const old = stage.color(colorTo)
        // The colour of a mark that has lived this share of its life.
        const tint = (age: number, alpha: number) => {
          const k = Math.min(Math.max(age, 0), 1)
          return `rgba(${Math.round(ink[0] + (old[0] - ink[0]) * k)},${Math.round(ink[1] + (old[1] - ink[1]) * k)},${Math.round(ink[2] + (old[2] - ink[2]) * k)},${alpha})`
        }
        ctx.shadowBlur = glow > 0 ? Math.max(size, 8) * 1.4 * glow : 0
        ctx.shadowColor = rgba(ink, Math.min(glow, 1))

        if (shape === "squares") {
          const cell = Math.max(grid, 6)
          const inset = Math.min(1.5, cell / 8)
          const radius = Math.min(4, cell / 5)
          for (const [key, c] of cells.current) {
            const age = (now - c.born) / life
            if (age >= 1) {
              cells.current.delete(key)
              continue
            }
            const fade = (1 - age) * (1 - age)
            ctx.shadowColor = tint(age, Math.min(glow, 1) * fade)
            ctx.fillStyle = tint(age, 0.9 * fade)
            ctx.beginPath()
            ctx.roundRect(c.col * cell + inset, c.row * cell + inset, cell - inset * 2, cell - inset * 2, radius)
            ctx.fill()
          }
          if (!cells.current.size && !idling) setAwake(false)
          return
        }

        const list = marks.current
        let dead = 0
        while (dead < list.length && now - list[dead].born >= life) dead++
        if (dead) list.splice(0, dead)
        if (!list.length) {
          last.current = null
          if (!idling) setAwake(false)
          return
        }

        if (shape === "dots") {
          for (const mark of list) {
            const left = 1 - (now - mark.born) / life
            ctx.shadowColor = tint(1 - left, Math.min(glow, 1) * left)
            ctx.fillStyle = tint(1 - left, 0.95 * left)
            ctx.beginPath()
            ctx.arc(mark.x, mark.y, Math.max((size / 2) * left, 0.2), 0, Math.PI * 2)
            ctx.fill()
          }
          return
        }

        // The ribbon: one curve through the middle of each pair of points,
        // drawn in short pieces so the width can taper towards the old end.
        ctx.fillStyle = rgba(ink, 1)
        ctx.lineCap = "round"
        ctx.lineJoin = "round"
        const widthAt = (mark: Mark) => Math.max(size * (1 - (now - mark.born) / life) ** 0.8, 0.2)
        if (list.length < 3) {
          const head = list[list.length - 1]
          ctx.beginPath()
          ctx.arc(head.x, head.y, widthAt(head) / 2, 0, Math.PI * 2)
          ctx.fill()
          return
        }
        let fromX = list[0].x
        let fromY = list[0].y
        for (let i = 1; i < list.length; i++) {
          const point = list[i]
          const next = list[i + 1]
          const toX = next ? (point.x + next.x) / 2 : point.x
          const toY = next ? (point.y + next.y) / 2 : point.y
          ctx.lineWidth = widthAt(point)
          const age = (now - point.born) / life
          ctx.strokeStyle = tint(age, 1)
          ctx.shadowColor = tint(age, Math.min(glow, 1))
          ctx.beginPath()
          ctx.moveTo(fromX, fromY)
          ctx.quadraticCurveTo(point.x, point.y, toX, toY)
          ctx.stroke()
          fromX = toX
          fromY = toY
        }
      },
    },
    [shape, color, colorTo, glow, size, life, grid, idling, record]
  )

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = root.current
    if (!el || reduced) return
    const box = el.getBoundingClientRect()
    if (!touched) {
      // The idle path ends here; the real trail starts fresh.
      marks.current = []
      last.current = null
      setTouched(true)
    }
    record(event.clientX - box.left, event.clientY - box.top)
    if (!awake) setAwake(true)
  }

  return (
    <div
      ref={root}
      className={cn("relative isolate overflow-hidden", className)}
      onPointerMove={onPointerMove}
      onPointerLeave={() => (last.current = null)}
    >
      {children}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full" />
    </div>
  )
}
