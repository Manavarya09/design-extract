"use client"

// designlang effects: Particle web.
// Written for the library; no third-party code.
// Glowing points drift slowly at three depths and thin lines join the ones
// that come close, fading with distance; a few points and their lines take a
// second colour. The pointer is one more node: lines reach out to it, and it
// gently pulls the points in or pushes them away.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, rgba, seeded, useCanvas, type Rgb } from "./lib/fx"

export type ParticleWebProps = {
  /** Points for every 10,000 square pixels. The total is capped at 320. */
  density?: number
  /** How fast the points drift. */
  speed?: number
  /** Points closer than this are joined, in pixels. */
  linkDistance?: number
  /** Point size, in pixels. */
  pointSize?: number
  /** Colour of the lines between points. Any CSS colour. */
  lineColor?: string
  /** Colour of the points, and of the lines to the pointer. */
  pointColor?: string
  /** Colour of about one point in five, and of the lines that touch it. */
  secondColor?: string
  /** What the pointer does to the points near it. */
  pointer?: "attract" | "repel" | "none"
  className?: string
  children?: React.ReactNode
}

type Point = { x: number; y: number; vx: number; vy: number; ex: number; ey: number; size: number; depth: number; tone: number }

const CAP = 320
const BUCKETS = 6

export function ParticleWeb({
  density = 2.4,
  speed = 1,
  linkDistance = 140,
  pointSize = 3,
  lineColor = "var(--primary)",
  pointColor = "var(--primary)",
  secondColor = "var(--ring)",
  pointer = "attract",
  className,
  children,
}: ParticleWebProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const points = React.useRef<Point[]>([])
  // The pointer's hold on the field eases in and out.
  const hold = React.useRef({ x: 0, y: 0, strength: 0 })
  const lines = React.useRef<number[][]>(Array.from({ length: BUCKETS * 2 }, () => []))
  const sprites = React.useRef<HTMLCanvasElement[]>([])
  const look = React.useRef({ onDark: true })

  useCanvas(
    canvas,
    {
      setup(stage) {
        // Points live on a field a little larger than the canvas, so one that
        // wraps round does so out of sight.
        const margin = Math.min(linkDistance * 0.5, 60)
        const w = stage.width + margin * 2
        const h = stage.height + margin * 2
        const count = Math.round(clamp((w * h * density) / 10000, 6, CAP))
        const list = points.current
        // Keep the points there are, so a resize or a new setting does not reshuffle.
        if (list.length > count) list.length = count
        const random = seeded(71 + list.length)
        while (list.length < count) {
          const angle = random() * Math.PI * 2
          // Three depths: the near points are larger, brighter and quicker.
          const depth = [0.55, 0.78, 1][Math.floor(random() * 3)]
          const pace = (5 + random() * 11) * depth
          list.push({
            x: random() * w - margin,
            y: random() * h - margin,
            vx: Math.cos(angle) * pace,
            vy: Math.sin(angle) * pace,
            ex: 0,
            ey: 0,
            size: (0.7 + random() * 0.6) * depth,
            depth,
            tone: random() < 0.2 ? 1 : 0,
          })
        }

        // One small picture of a glowing point for each colour, made once and
        // stamped for every point.
        const page = stage.color("var(--background)")
        const ink = stage.color("var(--foreground)")
        const light = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
        const dark = light(page) < light(ink)
        look.current.onDark = dark
        sprites.current = [stage.color(pointColor), stage.color(secondColor)].map((c) => {
          const sprite = document.createElement("canvas")
          sprite.width = sprite.height = 64
          const g = sprite.getContext("2d")
          if (g) {
            const core: Rgb = dark ? [(c[0] + ink[0]) / 2, (c[1] + ink[1]) / 2, (c[2] + ink[2]) / 2] : c
            const fill = g.createRadialGradient(32, 32, 0, 32, 32, 32)
            fill.addColorStop(0, rgba(core, 1))
            fill.addColorStop(0.14, rgba(core, 0.95))
            fill.addColorStop(0.22, rgba(c, dark ? 0.55 : 0.24))
            fill.addColorStop(0.5, rgba(c, dark ? 0.16 : 0.07))
            fill.addColorStop(1, rgba(c, 0))
            g.fillStyle = fill
            g.fillRect(0, 0, 64, 64)
          }
          return sprite
        })
      },
      frame(stage, _time, delta) {
        const { ctx, width, height } = stage
        const list = points.current
        const link = Math.max(20, linkDistance)
        const margin = Math.min(link * 0.5, 60)
        const fieldW = width + margin * 2
        const fieldH = height + margin * 2
        const e = hold.current
        const active = pointer !== "none" && stage.pointer.inside
        if (active) {
          const k = e.strength < 0.02 ? 1 : 1 - Math.exp(-delta * 14)
          e.x += (stage.pointer.x - e.x) * k
          e.y += (stage.pointer.y - e.y) * k
        }
        e.strength += ((active ? 1 : 0) - e.strength) * (1 - Math.exp(-delta * 5))
        const reach = link * 1.5
        const sign = pointer === "repel" ? -1 : 1

        // Move.
        const slow = Math.exp(-delta * 2.2)
        for (const p of list) {
          if (e.strength > 0.01 && delta > 0) {
            const dx = e.x - p.x
            const dy = e.y - p.y
            const d = Math.hypot(dx, dy)
            if (d < reach && d > 0.5) {
              // Strongest part-way out, nothing at the pointer itself, so points
              // gather round it without piling on top of it.
              const near = d / reach
              const force = sign > 0 ? near * (1 - near) * 4 * Math.min(1, d / 30) : (1 - near) ** 2 * 1.6
              p.ex += (dx / d) * force * sign * 90 * e.strength * delta
              p.ey += (dy / d) * force * sign * 90 * e.strength * delta
            }
          }
          p.ex *= slow
          p.ey *= slow
          p.x += (p.vx * speed + p.ex) * delta
          p.y += (p.vy * speed + p.ey) * delta
          if (p.x < -margin) p.x += fieldW
          else if (p.x > width + margin) p.x -= fieldW
          if (p.y < -margin) p.y += fieldH
          else if (p.y > height + margin) p.y -= fieldH
        }

        // Sort the points into a grid of link-sized cells, so each one is only
        // compared with its neighbours.
        const cols = Math.max(1, Math.ceil(fieldW / link))
        const rows = Math.max(1, Math.ceil(fieldH / link))
        const heads = new Int32Array(cols * rows).fill(-1)
        const next = new Int32Array(list.length)
        const cellOf = new Int32Array(list.length)
        for (let i = 0; i < list.length; i++) {
          const cx = clamp(Math.floor((list[i].x + margin) / link), 0, cols - 1)
          const cy = clamp(Math.floor((list[i].y + margin) / link), 0, rows - 1)
          const cell = cy * cols + cx
          cellOf[i] = cell
          next[i] = heads[cell]
          heads[cell] = i
        }
        const buckets = lines.current
        for (const bucket of buckets) bucket.length = 0
        const join = (a: Point, b: Point) => {
          const dx = a.x - b.x
          const dy = a.y - b.y
          const d2 = dx * dx + dy * dy
          if (d2 >= link * link) return
          const closeness = (1 - Math.sqrt(d2) / link) ** 2 * Math.min(a.depth, b.depth)
          const bucket = Math.min(BUCKETS - 1, Math.floor(closeness * BUCKETS))
          buckets[bucket + (a.tone || b.tone ? BUCKETS : 0)].push(a.x, a.y, b.x, b.y)
        }
        for (let i = 0; i < list.length; i++) {
          const cell = cellOf[i]
          const cx = cell % cols
          const cy = (cell - cx) / cols
          // Its own cell (later points only), then east, south-west, south, south-east.
          for (let j = next[i]; j !== -1; j = next[j]) join(list[i], list[j])
          if (cx + 1 < cols) for (let j = heads[cell + 1]; j !== -1; j = next[j]) join(list[i], list[j])
          if (cy + 1 < rows) {
            const below = cell + cols
            if (cx > 0) for (let j = heads[below - 1]; j !== -1; j = next[j]) join(list[i], list[j])
            for (let j = heads[below]; j !== -1; j = next[j]) join(list[i], list[j])
            if (cx + 1 < cols) for (let j = heads[below + 1]; j !== -1; j = next[j]) join(list[i], list[j])
          }
        }

        // Draw: a soft haze for depth, lines in a few steps of strength, the
        // pointer's lines, then the points.
        ctx.clearRect(0, 0, width, height)
        const line = stage.color(lineColor)
        const dot = stage.color(pointColor)
        const other = stage.color(secondColor)
        const onDark = look.current.onDark
        const span = Math.max(width, height)
        const haze = ctx.createRadialGradient(width * 0.5, height * 0.55, 0, width * 0.5, height * 0.55, span * 0.62)
        haze.addColorStop(0, rgba(dot, onDark ? 0.3 : 0.08))
        haze.addColorStop(0.55, rgba(dot, onDark ? 0.1 : 0.025))
        haze.addColorStop(1, rgba(dot, 0))
        ctx.fillStyle = haze
        ctx.fillRect(0, 0, width, height)

        // On a dark page light adds up where lines and points overlap.
        ctx.globalCompositeOperation = onDark ? "lighter" : "source-over"
        ctx.lineWidth = 1.2
        for (let b = 0; b < BUCKETS * 2; b++) {
          const segments = buckets[b]
          if (!segments.length) continue
          const strength = (0.1 + (((b % BUCKETS) + 0.5) / BUCKETS) * 0.85) * (onDark ? 1 : 0.5)
          ctx.strokeStyle = rgba(b < BUCKETS ? line : other, strength)
          ctx.beginPath()
          for (let s = 0; s < segments.length; s += 4) {
            ctx.moveTo(segments[s], segments[s + 1])
            ctx.lineTo(segments[s + 2], segments[s + 3])
          }
          ctx.stroke()
        }
        const stamps = sprites.current
        if (e.strength > 0.01) {
          for (const p of list) {
            const d = Math.hypot(p.x - e.x, p.y - e.y)
            if (d >= reach) continue
            ctx.strokeStyle = rgba(p.tone ? other : dot, (1 - d / reach) ** 1.5 * 0.8 * e.strength * p.depth)
            ctx.beginPath()
            ctx.moveTo(e.x, e.y)
            ctx.lineTo(p.x, p.y)
            ctx.stroke()
          }
          if (stamps[1]) {
            const r = Math.max(20, pointSize * 9)
            ctx.globalAlpha = e.strength
            ctx.drawImage(stamps[1], e.x - r, e.y - r, r * 2, r * 2)
            ctx.globalAlpha = 1
          }
        }
        for (const p of list) {
          const stamp = stamps[p.tone]
          if (!stamp) continue
          // The picture's bright centre is a seventh of its width.
          const r = pointSize * p.size * 4.4
          ctx.globalAlpha = 0.35 + 0.65 * p.depth
          ctx.drawImage(stamp, p.x - r, p.y - r, r * 2, r * 2)
        }
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = "source-over"
      },
    },
    [density, speed, linkDistance, pointSize, lineColor, pointColor, secondColor, pointer]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
