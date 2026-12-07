"use client"

// designlang effects: Grid pulse.
// Written for the library; no third-party code.
// A fine grid with pulses of light that run along its lines, now and then
// turning a corner at a crossing. Each pulse is a bright head with a glowing
// tail in one of two colours; crossings spark and cells flash as it passes,
// and the cell under the pointer lights softly and fades behind it.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, rgba, seeded, useCanvas, type Rgb } from "./lib/fx"

export type GridPulseProps = {
  /** Size of one grid cell, in pixels. */
  cell?: number
  /** How many pulses are travelling at once. */
  pulses?: number
  /** How fast the pulses travel. 1 is about 240 pixels a second. */
  speed?: number
  /** Colour of the grid lines. Any CSS colour. */
  lineColor?: string
  /** Colour of the pulses and of the cells they light. */
  pulseColor?: string
  /** Colour of every third pulse. */
  secondColor?: string
  /** Fade the grid out toward the edges. */
  fade?: boolean
  className?: string
  children?: React.ReactNode
}

type Pulse = {
  x: number
  y: number
  dx: number
  dy: number
  /** Distance left to the next crossing. */
  toNext: number
  /** Where it started and each corner it turned, newest first, as x, y pairs. */
  trail: number[]
  /** Seconds before it sets off. */
  wait: number
  /** 0 for the pulse colour, 1 for the second colour. */
  tone: number
}

type Field = {
  key: string
  cols: number
  rows: number
  ox: number
  oy: number
  flash: Float32Array
  /** Which colour each lit cell has. */
  tone: Uint8Array
  /** How brightly each crossing is lit. */
  node: Float32Array
  pulses: Pulse[]
  random: () => number
  grid: HTMLCanvasElement | null
  gridKey: string
}

export function GridPulse({
  cell = 40,
  pulses = 14,
  speed = 1,
  lineColor = "var(--input)",
  pulseColor = "var(--primary)",
  secondColor = "var(--ring)",
  fade = true,
  className,
  children,
}: GridPulseProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const field = React.useRef<Field | null>(null)

  const size = clamp(Math.round(cell), 12, 200)
  const tail = clamp(size * 6, 140, 420)

  const start = (f: Field, p: Pulse, wait: number) => {
    const width = f.cols * size
    const height = f.rows * size
    const across = f.random() < width / (width + height)
    const forward = f.random() < 0.5
    if (across) {
      const row = 1 + Math.floor(f.random() * Math.max(1, f.rows - 1))
      p.x = f.ox + (forward ? 0 : width)
      p.y = f.oy + row * size
      p.dx = forward ? 1 : -1
      p.dy = 0
    } else {
      const col = 1 + Math.floor(f.random() * Math.max(1, f.cols - 1))
      p.x = f.ox + col * size
      p.y = f.oy + (forward ? 0 : height)
      p.dx = 0
      p.dy = forward ? 1 : -1
    }
    p.toNext = size
    p.trail = [p.x, p.y]
    p.wait = wait
  }

  const step = (f: Field, delta: number, width: number, height: number) => {
    const fadeOut = Math.exp(-delta * 1.3)
    for (let i = 0; i < f.flash.length; i++) f.flash[i] = f.flash[i] < 0.004 ? 0 : f.flash[i] * fadeOut
    const nodeOut = Math.exp(-delta * 0.7)
    for (let i = 0; i < f.node.length; i++) f.node[i] = f.node[i] < 0.004 ? 0 : f.node[i] * nodeOut
    for (const p of f.pulses) {
      if (p.wait > 0) {
        p.wait -= delta * Math.max(speed, 0.2)
        continue
      }
      let left = 240 * speed * delta
      while (left > 0) {
        const move = Math.min(left, p.toNext)
        p.x += p.dx * move
        p.y += p.dy * move
        p.toNext -= move
        left -= move
        if (p.toNext > 0.001) break
        // At a crossing.
        p.toNext = size
        const col = Math.round((p.x - f.ox) / size)
        const row = Math.round((p.y - f.oy) / size)
        const inside = p.x > size && p.y > size && p.x < width - size && p.y < height - size
        if (col >= 0 && row >= 0 && col <= f.cols && row <= f.rows) {
          // Light one of the cells beside the line it is about to run along.
          const side = f.random() < 0.5 ? -1 : 0
          const c = p.dx !== 0 ? (p.dx > 0 ? col : col - 1) : col + side
          const r = p.dy !== 0 ? (p.dy > 0 ? row : row - 1) : row + side
          if (c >= 0 && r >= 0 && c < f.cols && r < f.rows && f.random() < 0.7) {
            f.flash[r * f.cols + c] = Math.max(f.flash[r * f.cols + c], 0.55 + f.random() * 0.45)
            f.tone[r * f.cols + c] = p.tone
          }
          f.node[row * (f.cols + 1) + col] = 1
        }
        if (inside && f.random() < 0.2) {
          const turn = f.random() < 0.5 ? 1 : -1
          const dx = p.dx
          p.dx = -p.dy * turn
          p.dy = dx * turn
          p.trail.unshift(p.x, p.y)
        }
      }
      if (p.x < -tail || p.y < -tail || p.x > width + tail || p.y > height + tail) start(f, p, 0.3 + f.random() * 2.2)
    }
  }

  useCanvas(
    canvas,
    {
      setup(stage) {
        const { width, height } = stage
        const cols = Math.ceil(width / size) + 1
        const rows = Math.ceil(height / size) + 1
        const key = `${Math.round(width)}x${Math.round(height)}x${size}`
        let f = field.current
        if (!f || f.key !== key) {
          f = field.current = {
            key,
            cols,
            rows,
            ox: Math.round((width - cols * size) / 2),
            oy: Math.round((height - rows * size) / 2),
            flash: new Float32Array(cols * rows),
            tone: new Uint8Array(cols * rows),
            node: new Float32Array((cols + 1) * (rows + 1)),
            pulses: [],
            random: seeded(29),
            grid: f ? f.grid : null,
            gridKey: "",
          }
        }
        const count = clamp(Math.round(pulses), 0, 40)
        const fresh = f.pulses.length === 0
        if (f.pulses.length > count) f.pulses.length = count
        while (f.pulses.length < count) {
          const p: Pulse = { x: 0, y: 0, dx: 1, dy: 0, toNext: size, trail: [], wait: 0, tone: f.pulses.length % 3 === 1 ? 1 : 0 }
          start(f, p, fresh ? f.pulses.length * 0.22 : f.random() * 1.2)
          f.pulses.push(p)
        }
        // Run it forward a little, unseen, so the first frame (and the still
        // picture for reduced motion) already has pulses under way.
        if (fresh) for (let i = 0; i < 90; i++) step(f, 1 / 30 / Math.max(speed, 0.2), width, height)

        // The grid itself is drawn once and copied each frame: a soft haze of
        // the two colours, the lines, and a dot on every crossing.
        const line = stage.color(lineColor)
        const first = stage.color(pulseColor)
        const second = stage.color(secondColor)
        const gridKey = `${key}:${stage.dpr}:${line.join()}:${first.join()}:${second.join()}`
        if (f.gridKey !== gridKey) {
          const grid = f.grid || (f.grid = document.createElement("canvas"))
          grid.width = stage.canvas.width
          grid.height = stage.canvas.height
          const g = grid.getContext("2d")
          if (g) {
            g.setTransform(stage.dpr, 0, 0, stage.dpr, 0, 0)
            g.clearRect(0, 0, width, height)
            const reach = Math.max(width, height)
            const haze = (x: number, y: number, radius: number, c: Rgb, alpha: number) => {
              const fill = g.createRadialGradient(x, y, 0, x, y, radius)
              fill.addColorStop(0, rgba(c, alpha))
              fill.addColorStop(0.5, rgba(c, alpha * 0.4))
              fill.addColorStop(1, rgba(c, 0))
              g.fillStyle = fill
              g.fillRect(0, 0, width, height)
            }
            haze(width * 0.5, height * 0.58, reach * 0.62, first, 0.3)
            haze(width * 0.84, height * 0.14, reach * 0.36, second, 0.1)
            g.strokeStyle = rgba(line, 0.5)
            g.lineWidth = 1
            g.beginPath()
            for (let c = 0; c <= cols; c++) {
              const x = f.ox + c * size + 0.5
              g.moveTo(x, 0)
              g.lineTo(x, height)
            }
            for (let r = 0; r <= rows; r++) {
              const y = f.oy + r * size + 0.5
              g.moveTo(0, y)
              g.lineTo(width, y)
            }
            g.stroke()
            g.fillStyle = rgba(line, 0.85)
            for (let c = 0; c <= cols; c++) for (let r = 0; r <= rows; r++) g.fillRect(f.ox + c * size - 0.5, f.oy + r * size - 0.5, 2, 2)
          }
          f.gridKey = gridKey
        }
      },
      frame(stage, _time, delta) {
        const f = field.current
        if (!f) return
        const { ctx, width, height, pointer } = stage
        step(f, delta, width, height)
        if (pointer.inside && delta > 0) {
          const c = Math.floor((pointer.x - f.ox) / size)
          const r = Math.floor((pointer.y - f.oy) / size)
          if (c >= 0 && r >= 0 && c < f.cols && r < f.rows) {
            const at = r * f.cols + c
            f.flash[at] += (Math.max(f.flash[at], 0.9) - f.flash[at]) * (1 - Math.exp(-delta * 16))
          }
        }

        ctx.clearRect(0, 0, width, height)
        if (f.grid) ctx.drawImage(f.grid, 0, 0, width, height)
        const page = stage.color("var(--background)")
        const ink = stage.color("var(--foreground)")
        const light = (c: Rgb) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]
        const dark = light(page) < light(ink)
        const tones = [stage.color(pulseColor), stage.color(secondColor)]
        // The hottest part of a pulse: toward white on a dark page, the colour itself on a light one.
        const hot = tones.map((c): Rgb => (dark ? [(c[0] + ink[0] * 2) / 3, (c[1] + ink[1] * 2) / 3, (c[2] + ink[2] * 2) / 3] : c))

        // Lit cells: a wash with a brighter rim.
        ctx.lineWidth = 1
        for (let r = 0; r < f.rows; r++) {
          for (let c = 0; c < f.cols; c++) {
            const level = f.flash[r * f.cols + c]
            if (level < 0.01) continue
            const tone = tones[f.tone[r * f.cols + c]]
            const x = f.ox + c * size
            const y = f.oy + r * size
            ctx.fillStyle = rgba(tone, level * 0.34)
            ctx.fillRect(x + 1, y + 1, size - 1, size - 1)
            ctx.strokeStyle = rgba(tone, level * 0.7)
            ctx.strokeRect(x + 0.5, y + 0.5, size, size)
          }
        }

        // On a dark page light adds up where it overlaps.
        ctx.globalCompositeOperation = dark ? "lighter" : "source-over"

        // Crossings a pulse has just been through stay lit for a moment.
        for (let r = 0; r <= f.rows; r++) {
          for (let c = 0; c <= f.cols; c++) {
            const level = f.node[r * (f.cols + 1) + c]
            if (level < 0.02) continue
            const x = f.ox + c * size + 0.5
            const y = f.oy + r * size + 0.5
            ctx.fillStyle = rgba(hot[0], level * 0.9)
            ctx.fillRect(x - 1.5, y - 1.5, 3, 3)
            ctx.fillStyle = rgba(tones[0], level * 0.6)
            ctx.fillRect(x - 5, y - 0.5, 10, 1)
            ctx.fillRect(x - 0.5, y - 5, 1, 10)
          }
        }

        // Pulses: the tail is walked back from the head, round any corners.
        // Each straight run is drawn three times, wide and faint to thin and
        // bright, which is what makes it glow.
        ctx.lineCap = "round"
        const fadeAt = (gone: number) => (1 - Math.min(1, gone / tail)) ** 1.7
        for (const p of f.pulses) {
          if (p.wait > 0) continue
          const tone = tones[p.tone]
          const core = hot[p.tone]
          let fromX = p.x + 0.5
          let fromY = p.y + 0.5
          let gone = 0
          for (let i = 0; i < p.trail.length && gone < tail; i += 2) {
            let toX = p.trail[i] + 0.5
            let toY = p.trail[i + 1] + 0.5
            let length = Math.hypot(toX - fromX, toY - fromY)
            if (length > tail - gone) {
              const keep = (tail - gone) / length
              toX = fromX + (toX - fromX) * keep
              toY = fromY + (toY - fromY) * keep
              length = tail - gone
              p.trail.length = i + 2
            }
            if (length > 0.5) {
              const passes: [number, number, Rgb][] = [[12, 0.12, tone], [5, 0.32, tone], [1.8, 1, core]]
              for (const [lineWidth, alpha, c] of passes) {
                const stroke = ctx.createLinearGradient(fromX, fromY, toX, toY)
                stroke.addColorStop(0, rgba(c, alpha * fadeAt(gone)))
                stroke.addColorStop(0.5, rgba(c, alpha * fadeAt(gone + length / 2)))
                stroke.addColorStop(1, rgba(c, alpha * fadeAt(gone + length)))
                ctx.strokeStyle = stroke
                ctx.lineWidth = lineWidth
                ctx.beginPath()
                ctx.moveTo(fromX, fromY)
                ctx.lineTo(toX, toY)
                ctx.stroke()
              }
            }
            gone += length
            fromX = p.trail[i] + 0.5
            fromY = p.trail[i + 1] + 0.5
          }
          const halo = ctx.createRadialGradient(p.x + 0.5, p.y + 0.5, 0, p.x + 0.5, p.y + 0.5, 30)
          halo.addColorStop(0, rgba(tone, 0.75))
          halo.addColorStop(0.3, rgba(tone, 0.26))
          halo.addColorStop(1, rgba(tone, 0))
          ctx.fillStyle = halo
          ctx.fillRect(p.x - 30, p.y - 30, 61, 61)
          ctx.fillStyle = rgba(core, 1)
          ctx.beginPath()
          ctx.arc(p.x + 0.5, p.y + 0.5, 2.6, 0, Math.PI * 2)
          ctx.fill()
        }
        ctx.globalCompositeOperation = "source-over"
      },
    },
    [size, pulses, speed, lineColor, pulseColor, secondColor]
  )

  // Any opaque colour works as the solid part of a mask.
  const mask = fade ? "radial-gradient(ellipse 80% 85% at 50% 50%, var(--background) 45%, transparent 100%)" : undefined

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="absolute inset-0 -z-10 size-full"
        style={{ maskImage: mask, WebkitMaskImage: mask }}
      />
      {children}
    </div>
  )
}
