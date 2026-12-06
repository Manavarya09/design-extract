"use client"

// designlang effects: Dot globe.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A turning globe made of dots. Land is drawn as bright dots that breathe,
// sea as a faint lattice; the colour runs from one accent to the other across
// the face, the far side shows through, and pins pulse where you place them.
// Drag it to spin it.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, noise2, rgba, useCanvas, type Rgb } from "./lib/fx"

export type DotGlobePin = { lat: number; lon: number }

export type DotGlobeProps = {
  /** Rows of dots from pole to pole. More is finer. */
  density?: number
  /** Turns per minute. 0 holds it still. */
  speed?: number
  /** How far the axis leans toward you, in degrees. */
  tilt?: number
  /** Dot size, as a share of the gap between rows. */
  dotSize?: number
  /** How much the land dots breathe, 0 to 1. */
  pulse?: number
  /** Share of the surface that is land, 0 to 1. */
  land?: number
  /** Colour of the dots on the left of the face. Any CSS colour. */
  color?: string
  /** Colour of the dots on the right of the face, and of the pins. */
  colorTo?: string
  /** Show the pins. */
  showPins?: boolean
  /** Where the pins sit, in degrees of latitude and longitude. */
  pins?: DotGlobePin[]
  /** Changes the shape of the land. */
  seed?: number
  className?: string
}

const DEFAULT_PINS: DotGlobePin[] = [
  { lat: 34, lon: -20 },
  { lat: 12, lon: 38 },
  { lat: -24, lon: 96 },
  { lat: 48, lon: 150 },
  { lat: -8, lon: -110 },
  { lat: 28, lon: -160 },
]

type Field = { x: Float32Array; y: Float32Array; z: Float32Array; land: Uint8Array; phase: Float32Array; count: number }

// Dots in rows of latitude, each row holding as many as fit its circle, so the
// spacing is even everywhere. Land is a noise field cut at the height that
// leaves the asked-for share above water.
function buildField(rows: number, land: number, seed: number): Field {
  const points: [number, number, number][] = []
  for (let row = 0; row < rows; row++) {
    const lat = ((row + 0.5) / rows - 0.5) * Math.PI
    const ring = Math.max(1, Math.round(Math.cos(lat) * rows * 2))
    for (let i = 0; i < ring; i++) {
      const lon = ((i + (row % 2) * 0.5) / ring) * Math.PI * 2
      points.push([Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)])
    }
  }
  const count = points.length
  const height = new Float32Array(count)
  const s = seed * 7.31
  for (let i = 0; i < count; i++) {
    const [x, y, z] = points[i]
    const wide = noise2(x * 1.7 + s, y * 1.7 + 9) + noise2(y * 1.7 + 17 + s, z * 1.7 + 3) + noise2(z * 1.7 + 29, x * 1.7 + 11 + s)
    const fine = noise2(x * 4.3 + 41, y * 4.3 + s) + noise2(y * 4.3 + s, z * 4.3 + 57) + noise2(z * 4.3 + 71 + s, x * 4.3)
    height[i] = wide / 3 + (fine / 3) * 0.42
  }
  const sorted = Array.from(height).sort((a, b) => a - b)
  const cut = sorted[Math.min(count - 1, Math.floor(count * (1 - clamp(land))))]
  const field: Field = { x: new Float32Array(count), y: new Float32Array(count), z: new Float32Array(count), land: new Uint8Array(count), phase: new Float32Array(count), count }
  for (let i = 0; i < count; i++) {
    field.x[i] = points[i][0]
    field.y[i] = points[i][1]
    field.z[i] = points[i][2]
    field.land[i] = land > 0 && height[i] >= cut ? 1 : 0
    field.phase[i] = height[i] * 40
  }
  return field
}

const STEPS = 14

export function DotGlobe({
  density = 46,
  speed = 2,
  tilt = 18,
  dotSize = 0.5,
  pulse = 0.5,
  land = 0.4,
  color = "var(--primary)",
  colorTo = "var(--ring)",
  showPins = true,
  pins = DEFAULT_PINS,
  seed = 3,
  className,
}: DotGlobeProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const field = React.useMemo(() => buildField(Math.round(clamp(density, 12, 90)), land, seed), [density, land, seed])
  // Rotation is kept between frames so a drag adds to it and coasts out.
  const turn = React.useRef({ angle: 0.9, coast: 0, lastX: 0, held: false })
  const ramp = React.useRef<string[]>([])

  useCanvas(
    canvas,
    {
      stillAt: 2,
      setup(stage) {
        const a = stage.color(color)
        const b = stage.color(colorTo)
        ramp.current = Array.from({ length: STEPS }, (_, i) => {
          const t = i / (STEPS - 1)
          return rgba([Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)] as Rgb)
        })
      },
      frame(stage, time, delta) {
        const { ctx, width, height, pointer } = stage
        const from = stage.color(color)
        const to = stage.color(colorTo)
        const card = stage.color("var(--card)")
        const page = stage.color("var(--background)")
        const ink = stage.color("var(--foreground)")
        const cx = width / 2
        const cy = height / 2
        const radius = (Math.min(width, height) / 2) * 0.8
        const state = turn.current

        // Dragging turns it by hand; letting go leaves it coasting.
        if (pointer.down && Math.hypot(pointer.x - cx, pointer.y - cy) < radius * 1.25) {
          if (state.held) {
            const moved = (pointer.x - state.lastX) / radius
            state.angle += moved
            state.coast = delta > 0 ? moved / delta : 0
          }
          state.held = true
          state.lastX = pointer.x
        } else {
          state.held = false
          state.coast *= Math.exp(-delta * 2.2)
          state.angle += (speed * Math.PI * 2 * delta) / 60 + state.coast * delta
        }
        const ca = Math.cos(state.angle)
        const sa = Math.sin(state.angle)
        const lean = (tilt * Math.PI) / 180
        const ct = Math.cos(lean)
        const st = Math.sin(lean)

        ctx.clearRect(0, 0, width, height)

        // Light behind the ball, then the ball itself.
        const halo = ctx.createRadialGradient(cx, cy, radius * 0.86, cx, cy, radius * 1.25)
        halo.addColorStop(0, rgba(from, 0.42))
        halo.addColorStop(0.45, rgba(from, 0.12))
        halo.addColorStop(1, rgba(from, 0))
        ctx.fillStyle = halo
        ctx.fillRect(0, 0, width, height)
        const body = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.45, radius * 0.05, cx, cy, radius)
        body.addColorStop(0, rgba(card, 1))
        body.addColorStop(0.7, rgba(page, 1))
        body.addColorStop(1, rgba([Math.round((page[0] + from[0]) / 2), Math.round((page[1] + from[1]) / 2), Math.round((page[2] + from[2]) / 2)] as Rgb, 1))
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.fillStyle = body
        ctx.fill()

        const gap = (Math.PI * radius) / Math.max(12, density)
        const base = Math.max(0.5, (gap * clamp(dotSize, 0.1, 1)) / 2)
        const colours = ramp.current
        const breathe = stage.still ? 0 : pulse

        for (let i = 0; i < field.count; i++) {
          const x0 = field.x[i]
          const y0 = field.y[i]
          const z0 = field.z[i]
          const x = x0 * ca + z0 * sa
          const z1 = -x0 * sa + z0 * ca
          const y = y0 * ct - z1 * st
          const z = y0 * st + z1 * ct
          const isLand = field.land[i] === 1
          if (z < 0) {
            // The far side, seen through the ball.
            if (!isLand || z > -0.12) continue
            ctx.globalAlpha = 0.16 * -z
            ctx.fillStyle = colours[Math.round((x * 0.5 + 0.5) * (STEPS - 1))]
            const r = base * 0.7
            ctx.fillRect(cx + x * radius - r, cy - y * radius - r, r * 2, r * 2)
            continue
          }
          const px = cx + x * radius
          const py = cy - y * radius
          if (isLand) {
            const swell = 1 + breathe * 0.45 * Math.sin(time * 1.6 + field.phase[i])
            const r = base * (0.45 + 0.75 * z) * swell
            ctx.globalAlpha = clamp(0.25 + z * 1.1)
            ctx.fillStyle = colours[Math.round((x * 0.5 + 0.5) * (STEPS - 1))]
            ctx.beginPath()
            ctx.arc(px, py, r, 0, Math.PI * 2)
            ctx.fill()
          } else {
            const r = base * 0.34
            ctx.globalAlpha = 0.28 * z
            ctx.fillStyle = rgba(ink)
            ctx.fillRect(px - r, py - r, r * 2, r * 2)
          }
        }
        ctx.globalAlpha = 1

        // A lit edge, brightest where the second colour sits.
        const rim = ctx.createLinearGradient(cx - radius, cy, cx + radius, cy)
        rim.addColorStop(0, rgba(from, 0.75))
        rim.addColorStop(1, rgba(to, 0.75))
        ctx.lineWidth = 1.25
        ctx.strokeStyle = rim
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.stroke()
        const sheen = ctx.createRadialGradient(cx, cy, radius * 0.7, cx, cy, radius)
        sheen.addColorStop(0, rgba(from, 0))
        sheen.addColorStop(1, rgba(from, 0.3))
        ctx.fillStyle = sheen
        ctx.beginPath()
        ctx.arc(cx, cy, radius, 0, Math.PI * 2)
        ctx.fill()

        if (showPins) {
          pins.forEach((pin, index) => {
            const la = (pin.lat * Math.PI) / 180
            const lo = (pin.lon * Math.PI) / 180
            const x0 = Math.cos(la) * Math.sin(lo)
            const y0 = Math.sin(la)
            const z0 = Math.cos(la) * Math.cos(lo)
            const x = x0 * ca + z0 * sa
            const z1 = -x0 * sa + z0 * ca
            const y = y0 * ct - z1 * st
            const z = y0 * st + z1 * ct
            if (z < 0.08) return
            const show = clamp((z - 0.08) * 5)
            const fx = cx + x * radius
            const fy = cy - y * radius
            const lift = 1.13
            const hx = cx + x * radius * lift
            const hy = cy - y * radius * lift
            // A ring spreading on the ground under the pin.
            const beat = stage.still ? 0.45 : (time * 0.55 + index * 0.37) % 1
            ctx.globalAlpha = show * (1 - beat) * 0.9
            ctx.strokeStyle = rgba(to)
            ctx.lineWidth = 1.5
            ctx.beginPath()
            ctx.ellipse(fx, fy, radius * 0.02 + radius * 0.09 * beat, (radius * 0.02 + radius * 0.09 * beat) * (0.35 + 0.65 * z), 0, 0, Math.PI * 2)
            ctx.stroke()
            ctx.globalAlpha = show
            ctx.beginPath()
            ctx.moveTo(fx, fy)
            ctx.lineTo(hx, hy)
            ctx.stroke()
            const head = Math.max(2.5, radius * 0.022)
            const glow = ctx.createRadialGradient(hx, hy, 0, hx, hy, head * 4.5)
            glow.addColorStop(0, rgba(to, 0.55))
            glow.addColorStop(1, rgba(to, 0))
            ctx.fillStyle = glow
            ctx.fillRect(hx - head * 5, hy - head * 5, head * 10, head * 10)
            ctx.fillStyle = rgba(to)
            ctx.beginPath()
            ctx.arc(hx, hy, head, 0, Math.PI * 2)
            ctx.fill()
          })
          ctx.globalAlpha = 1
        }
      },
    },
    [field, speed, tilt, dotSize, pulse, color, colorTo, showPins, pins, density]
  )

  return (
    <div className={cn("relative aspect-square w-full touch-pan-y select-none", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
    </div>
  )
}
