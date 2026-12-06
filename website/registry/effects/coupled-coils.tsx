"use client"

// designlang effects: Coupled coils.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// Two flat spiral coils seen from above and to one side, one over the other,
// with loops of field passing through both. Dashes run along the loops,
// bright sparks ride them from the lower coil to the upper one, current runs
// round each winding and the upper coil glows as it picks the field up. The
// upper coil follows the pointer sideways; the further off-centre it goes,
// the weaker the link. Drawn on a 2D canvas with its own small projection.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, rgba, useCanvas } from "./lib/fx"

export type CoupledCoilsProps = {
  /** How fast the field and the current move. 1 is a calm default. */
  speed?: number
  /** How many directions the loops of field leave in. Three loops each. */
  lines?: number
  /** Turns of wire in each coil. */
  turns?: number
  /** Distance between the coils, as a share of their radius. */
  gap?: number
  /** How much you look down on the coils: 0 is edge-on, 1 is from above. */
  tilt?: number
  /** How far the upper coil wanders when nobody is pointing. 0 keeps it still. */
  drift?: number
  /** Colour of the lower coil and the field near it. Any CSS colour. */
  color?: string
  /** Colour of the upper coil and the field near it. */
  accentColor?: string
  className?: string
  children?: React.ReactNode
}

const TAU = Math.PI * 2
// Each loop: distance of its middle from the axis, and its height, in coil radii.
const SHELLS = [
  { a: 0.5, b: 1.2, weight: 1 },
  { a: 0.82, b: 1.75, weight: 0.8 },
  { a: 1.18, b: 2.35, weight: 0.55 },
]
const STEPS = 44

export function CoupledCoils({
  speed = 1,
  lines = 10,
  turns = 5,
  gap = 0.7,
  tilt = 0.34,
  drift = 0.5,
  color = "var(--primary)",
  accentColor = "var(--ring)",
  className,
  children,
}: CoupledCoilsProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const state = React.useRef({ offset: 0 })

  useCanvas(
    canvas,
    {
      stillAt: 2.2,
      frame(stage, time, delta) {
        const { ctx, width, height, pointer } = stage
        const low = stage.color(color)
        const high = stage.color(accentColor)
        const ink = stage.color("var(--foreground)")
        const t = time * speed
        const count = Math.max(2, Math.round(lines))
        const up = Math.sin(clamp(tilt, 0.05, 1) * (Math.PI / 2))
        const side = Math.cos(clamp(tilt, 0.05, 1) * (Math.PI / 2))
        const half = gap / 2
        const tall = SHELLS[2].b * gap
        const scale = Math.min(width / 5.3, height / (2 * (tall * side + 1.6 * up) + 0.3))
        const cx = width / 2
        const cy = height / 2
        const px = (x: number) => cx + x * scale
        const py = (y: number, z: number) => cy + y * up * scale - z * side * scale

        // The upper coil goes where the pointer is, or wanders a little.
        const s = state.current
        const want = pointer.inside ? clamp((pointer.x - cx) / scale, -1.5, 1.5) : Math.sin(t * 0.45) * 0.55 * drift
        s.offset = stage.still ? 0.2 * drift : s.offset + (want - s.offset) * (1 - Math.exp(-delta * 4))
        const off = s.offset
        const link = clamp(1 - Math.abs(off) / 1.7, 0.12, 1)
        const pulse = 0.72 + 0.28 * Math.sin(t * 2.4)

        ctx.clearRect(0, 0, width, height)
        ctx.lineCap = "round"
        ctx.lineJoin = "round"

        // Colour runs from the lower coil's to the upper coil's up the picture.
        const fade = (alpha: number) => {
          const g = ctx.createLinearGradient(0, py(0, -tall * 0.8), 0, py(0, tall * 0.8))
          g.addColorStop(0, rgba(low, alpha))
          g.addColorStop(1, rgba(high, alpha))
          return g
        }
        const lean = (z: number) => off * 0.55 * clamp(0.5 + z / (gap * 1.6))
        const spot = (phi: number, shell: (typeof SHELLS)[number], u: number): [number, number] => {
          const ang = u * TAU
          const rho = shell.a * (1 - 0.84 * Math.cos(ang))
          const z = shell.b * gap * Math.sin(ang)
          return [px(rho * Math.cos(phi) + lean(z)), py(rho * Math.sin(phi), z)]
        }
        const field = (front: boolean) => {
          for (let i = 0; i < count; i++) {
            const phi = (i / count) * TAU + 0.3
            if (Math.sin(phi) >= 0 !== front) continue
            const depth = front ? 1 : 0.5
            SHELLS.forEach((shell, k) => {
              const strength = shell.weight * depth * (k === 0 ? link : 0.5 + link * 0.5)
              ctx.beginPath()
              for (let n = 0; n <= STEPS; n++) {
                const [x, y] = spot(phi, shell, n / STEPS)
                if (n) ctx.lineTo(x, y)
                else ctx.moveTo(x, y)
              }
              ctx.setLineDash([])
              ctx.lineWidth = 5
              ctx.strokeStyle = fade(0.05 * strength)
              ctx.stroke()
              ctx.setLineDash([scale * 0.09, scale * 0.07])
              ctx.lineDashOffset = -t * scale * 0.45
              ctx.lineWidth = front ? 1.5 : 1.1
              ctx.strokeStyle = fade(0.6 * strength)
              ctx.stroke()
              ctx.setLineDash([])
              // Two sparks a loop, each with a short tail.
              for (let j = 0; j < 2; j++) {
                const u = (t * 0.16 * (1.25 - k * 0.2) + j / 2 + i * 0.137 + k * 0.31) % 1
                const lift = Math.sin(u * TAU)
                const tint = lift > 0 ? high : low
                for (let tail = 3; tail >= 0; tail--) {
                  const [x, y] = spot(phi, shell, (u - tail * 0.013 + 1) % 1)
                  const size = (front ? 2.6 : 1.9) * (1 - tail * 0.2) * (0.6 + 0.4 * link)
                  if (tail === 0) {
                    ctx.fillStyle = rgba(tint, 0.2 * strength)
                    ctx.beginPath()
                    ctx.arc(x, y, size * 3.2, 0, TAU)
                    ctx.fill()
                  }
                  ctx.fillStyle = rgba(tail === 0 ? ink : tint, (tail === 0 ? 0.95 : 0.5 - tail * 0.12) * Math.min(1, strength + 0.25))
                  ctx.beginPath()
                  ctx.arc(x, y, size, 0, TAU)
                  ctx.fill()
                }
              }
            })
          }
        }
        // One winding: a flat spiral, a soft glow under it and current running round it.
        const coil = (z: number, shift: number, tint: [number, number, number], glow: number, spin: number) => {
          const loops = Math.max(1, Math.round(turns))
          const points = loops * 56
          ctx.beginPath()
          for (let n = 0; n <= points; n++) {
            const ang = (n / points) * loops * TAU
            const r = 1 - 0.55 * (n / points)
            const x = px(r * Math.cos(ang) + shift)
            const y = py(r * Math.sin(ang), z)
            if (n) ctx.lineTo(x, y)
            else ctx.moveTo(x, y)
          }
          ctx.setLineDash([])
          ctx.lineWidth = 9 + glow * 8
          ctx.strokeStyle = rgba(tint, 0.1 + glow * 0.14)
          ctx.stroke()
          ctx.lineWidth = 2.6
          ctx.strokeStyle = rgba(tint, 0.95)
          ctx.stroke()
          ctx.setLineDash([scale * 0.12, scale * 0.5])
          ctx.lineDashOffset = -spin * scale * 0.9
          ctx.lineWidth = 1.4
          ctx.strokeStyle = rgba(ink, 0.5 + glow * 0.4)
          ctx.stroke()
          ctx.setLineDash([])
        }
        const halo = (z: number, shift: number, tint: [number, number, number], strength: number) => {
          const x = px(shift)
          const y = py(0, z)
          const r = scale * 1.5
          const g = ctx.createRadialGradient(x, y, 0, x, y, r)
          g.addColorStop(0, rgba(tint, 0.42 * strength))
          g.addColorStop(0.45, rgba(tint, 0.14 * strength))
          g.addColorStop(1, rgba(tint, 0))
          ctx.save()
          ctx.translate(x, y)
          ctx.scale(1, Math.max(up, 0.25))
          ctx.translate(-x, -y)
          ctx.fillStyle = g
          ctx.beginPath()
          ctx.arc(x, y, r, 0, TAU)
          ctx.fill()
          ctx.restore()
        }

        field(false)
        halo(-half, 0, low, 0.8)
        coil(-half, 0, low, 0.5, t)
        halo(half, off, high, link * pulse)
        coil(half, off, high, link * pulse, t * link)
        field(true)
      },
    },
    [speed, lines, turns, gap, tilt, drift, color, accentColor]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
