"use client"

// designlang effects: Beam lanes.
// Adapted from Eldora UI (photon-beam.tsx), https://github.com/karthikmudunuri/eldoraui
//
// MIT License
// Copyright (c) Mudunuri Bhaskara Karthikeya Varma
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.
//
// Changes: drawn on a 2D canvas instead of three.js with a bloom pass (no new
// dependency), colours from theme variables, the bundle leans to the pointer,
// seeded start, a still frame for reduced motion, pauses off screen.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, rgba, seeded, useCanvas } from "./lib/fx"

export type BeamLanesProps = {
  /** How many lanes fan out of the beam. */
  lines?: number
  /** How many pulses of light travel along them. */
  signals?: number
  /** How fast the pulses travel: 1 is the designed pace. */
  speed?: number
  /** How tall the fan is at its open end, as a share of the height. */
  spread?: number
  /** Where the lanes meet, from 0 (left edge) to 1 (right edge). */
  focus?: number
  /** How much the lanes sway. 0 holds them still. */
  wave?: number
  /** Length of the tail behind each pulse, from 0 to 1. */
  trail?: number
  /** Which way the pulses run. */
  direction?: "in" | "out"
  /** Colour of the lanes. Any CSS colour. */
  color?: string
  /** Colour of most pulses. */
  signalColor?: string
  className?: string
  children?: React.ReactNode
}

type Signal = { lane: number; at: number; pace: number; tint: number }

const SEGMENTS = 44

export function BeamLanes({
  lines = 56,
  signals = 70,
  speed = 1,
  spread = 1,
  focus = 0.64,
  wave = 1,
  trail = 0.5,
  direction = "in",
  color = "var(--primary)",
  signalColor = "var(--ring)",
  className,
  children,
}: BeamLanesProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const pulses = React.useRef<Signal[]>([])
  const lean = React.useRef(0)

  useCanvas(
    canvas,
    {
      stillAt: 3,
      setup() {
        const random = seeded(signals * 17 + lines)
        pulses.current = Array.from({ length: Math.max(0, Math.round(signals)) }, () => ({
          lane: Math.floor(random() * lines),
          at: random(),
          pace: 0.07 + random() * 0.13,
          tint: random(),
        }))
      },
      frame(stage, time, delta) {
        const { ctx, width, height, pointer } = stage
        const lane = stage.color(color)
        const light = stage.color(signalColor)
        const page = stage.color("var(--background)")
        const dark = page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 110
        const count = Math.max(2, Math.round(lines))
        const meet = width * clamp(focus, 0.15, 0.95)
        const tall = height * 0.62 * spread
        // The whole bundle leans a little towards the pointer.
        const want = pointer.inside && !stage.still ? (pointer.y / height - 0.5) * height * 0.22 : 0
        lean.current += (want - lean.current) * (stage.still ? 1 : 1 - Math.exp(-delta * 4))
        const middle = height / 2 + lean.current

        // A lane: fanned wide at the left, easing into one straight beam.
        const place = (t: number, index: number, out: { x: number; y: number }) => {
          const x = t * width
          let y = middle
          if (x < meet) {
            const ratio = x / meet
            const open = ((Math.cos(ratio * Math.PI) + 1) / 2) ** 0.83
            const side = (index / (count - 1) - 0.5) * 2
            y += side * tall * open
            y += Math.sin(time * 1.6 * (stage.still ? 0 : 1) + x * 0.012 + index * 1.7) * 5 * wave * open
            y -= lean.current * open
          }
          out.x = x
          out.y = y
        }
        const point = { x: 0, y: 0 }

        ctx.clearRect(0, 0, width, height)
        ctx.globalCompositeOperation = dark ? "lighter" : "source-over"
        ctx.lineCap = "round"
        ctx.lineJoin = "round"

        // Light pooled where the lanes meet, and along the beam.
        const pool = ctx.createRadialGradient(meet, middle, 0, meet, middle, height * 0.5)
        pool.addColorStop(0, rgba(lane, dark ? 0.34 : 0.2))
        pool.addColorStop(1, rgba(lane, 0))
        ctx.fillStyle = pool
        ctx.fillRect(0, 0, width, height)
        ctx.shadowColor = rgba(lane, 0.9)
        ctx.shadowBlur = 26
        ctx.strokeStyle = rgba(lane, dark ? 0.7 : 0.5)
        ctx.lineWidth = 2
        for (let pass = 0; pass < 2; pass++) {
          ctx.beginPath()
          ctx.moveTo(meet, middle)
          ctx.lineTo(width + 40, middle)
          ctx.stroke()
        }
        ctx.shadowBlur = 0

        ctx.lineWidth = 1
        ctx.strokeStyle = rgba(lane, dark ? 0.34 : 0.3)
        for (let i = 0; i < count; i++) {
          ctx.beginPath()
          for (let s = 0; s <= SEGMENTS; s++) {
            place(s / SEGMENTS, i, point)
            if (s === 0) ctx.moveTo(point.x, point.y)
            else ctx.lineTo(point.x, point.y)
          }
          ctx.stroke()
        }

        // The pulses: a tail of short strokes, brighter towards the head.
        const tailLength = 0.02 + clamp(trail) * 0.14
        const pieces = 9
        for (const pulse of pulses.current) {
          if (!stage.still) {
            pulse.at += pulse.pace * speed * delta
            if (pulse.at > 1 + tailLength) {
              pulse.at = 0
              pulse.lane = Math.floor(Math.random() * count)
              pulse.pace = 0.07 + Math.random() * 0.13
              pulse.tint = Math.random()
            }
          }
          const index = Math.min(pulse.lane, count - 1)
          const shade = pulse.tint < 0.68 ? light : lane
          const forward = direction === "in"
          for (let j = 0; j < pieces; j++) {
            const from = pulse.at - tailLength * (1 - j / pieces)
            const to = pulse.at - tailLength * (1 - (j + 1) / pieces)
            if (to < 0 || from > 1) continue
            const a = clamp(from)
            const b = clamp(to)
            ctx.strokeStyle = rgba(shade, ((j + 1) / pieces) ** 2 * 0.95)
            ctx.lineWidth = 1 + (j / pieces) * 1.6
            ctx.beginPath()
            place(forward ? a : 1 - a, index, point)
            ctx.moveTo(point.x, point.y)
            place(forward ? b : 1 - b, index, point)
            ctx.lineTo(point.x, point.y)
            ctx.stroke()
          }
          if (pulse.at >= 0 && pulse.at <= 1) {
            place(forward ? pulse.at : 1 - pulse.at, index, point)
            ctx.shadowColor = rgba(shade, 0.95)
            ctx.shadowBlur = 14
            ctx.fillStyle = rgba(shade, 1)
            ctx.beginPath()
            ctx.arc(point.x, point.y, 1.9, 0, Math.PI * 2)
            ctx.fill()
            ctx.shadowBlur = 0
          }
        }
        ctx.globalCompositeOperation = "source-over"
      },
    },
    [lines, signals, color, signalColor]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
