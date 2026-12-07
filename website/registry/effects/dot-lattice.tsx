"use client"

// designlang effects: Dot lattice.
// Written for the library; no third-party code.
// A background of evenly spaced dots. Near the pointer they swell, take the
// accent colour and lean away from it; a slow swell crosses the field when
// nothing is pointing at it.

import * as React from "react"

import { cn } from "@/lib/utils"

import { rgba, useCanvas } from "./lib/fx"

export type DotLatticeProps = {
  /** Distance between dots, in pixels. */
  gap?: number
  /** Dot size at rest, in pixels. */
  size?: number
  /** How far the pointer reaches, in pixels. */
  reach?: number
  /** How far a dot leans away from the pointer, in pixels. */
  push?: number
  /** The idle swell: 0 turns it off. */
  drift?: number
  /** Colour of the dots at rest. Any CSS colour. */
  color?: string
  /** Colour the dots take near the pointer. */
  activeColor?: string
  className?: string
  children?: React.ReactNode
}

export function DotLattice({
  gap = 22,
  size = 1.6,
  reach = 140,
  push = 10,
  drift = 1,
  color = "var(--input)",
  activeColor = "var(--primary)",
  className,
  children,
}: DotLatticeProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  // The pointer's pull eases in and out so the field never jumps.
  const ease = React.useRef({ x: 0, y: 0, strength: 0 })

  useCanvas(
    canvas,
    {
      frame(stage, time, delta) {
        const { ctx, width, height, pointer } = stage
        const rest = stage.color(color)
        const active = stage.color(activeColor)
        const e = ease.current
        const k = 1 - Math.exp(-delta * 9)
        if (pointer.inside) {
          e.x += (pointer.x - e.x) * (e.strength < 0.02 ? 1 : k)
          e.y += (pointer.y - e.y) * (e.strength < 0.02 ? 1 : k)
        }
        e.strength += ((pointer.inside ? 1 : 0) - e.strength) * (1 - Math.exp(-delta * 5))

        ctx.clearRect(0, 0, width, height)
        const cols = Math.ceil(width / gap) + 1
        const rows = Math.ceil(height / gap) + 1
        const offsetX = (width - (cols - 1) * gap) / 2
        const offsetY = (height - (rows - 1) * gap) / 2
        for (let row = 0; row < rows; row++) {
          for (let col = 0; col < cols; col++) {
            let x = offsetX + col * gap
            let y = offsetY + row * gap
            // The idle swell: a diagonal wave, drawn still for reduced motion.
            // Two crossing waves, so crests gather into moving bands.
            const wave = drift
              ? ((Math.sin(x * 0.012 + y * 0.018 - time * 0.9 * drift) + 1) / 2) *
                ((Math.sin(x * 0.007 - y * 0.011 + time * 0.55 * drift) + 1) / 2)
              : 0
            const crest = wave * wave
            let near = 0
            if (e.strength > 0.01) {
              const dx = x - e.x
              const dy = y - e.y
              const distance = Math.hypot(dx, dy)
              near = Math.max(0, 1 - distance / reach) ** 2 * e.strength
              if (near > 0 && distance > 0.01) {
                x += (dx / distance) * near * push
                y += (dy / distance) * near * push
              }
            }
            const radius = (size / 2) * (1 + crest * 1.6 * Math.min(drift, 1.5) + near * 2.2)
            ctx.beginPath()
            ctx.arc(x, y, radius, 0, Math.PI * 2)
            ctx.fillStyle = rgba(rest, 0.55 + wave * 0.45)
            ctx.fill()
            // Crests and dots near the pointer take the second colour.
            const lit = Math.min(1, near * 1.6 + crest * 0.9)
            if (lit > 0.02) {
              ctx.fillStyle = rgba(active, lit)
              ctx.fill()
            }
          }
        }
      },
    },
    [gap, size, reach, push, drift, color, activeColor]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
