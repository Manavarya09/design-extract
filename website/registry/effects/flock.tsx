"use client"

// designlang effects: Flock.
// Adapted from Animata (boids-ecosystem.tsx), https://github.com/codse/animata
//
// MIT License
// Copyright (c) Animata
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
// Changes: colours from theme variables, tails drawn per bird on a clear canvas
// (no background wash), a slow wandering lure, frame-rate independent steps,
// seeded start, a settled still frame for reduced motion, pauses off screen.

import * as React from "react"

import { cn } from "@/lib/utils"

import { rgba, seeded, useCanvas, type Rgb, type Stage } from "./lib/fx"

export type FlockProps = {
  /** How many birds. */
  count?: number
  /** How fast they fly: 1 is the designed pace. */
  speed?: number
  /** Length of a bird, in pixels. */
  size?: number
  /** Length of the tail behind each bird: 0 is none, 1 is long. */
  trail?: number
  /** How strongly birds pull together and match their neighbours. */
  cohesion?: number
  /** How far the pointer scatters them, in pixels. 0 turns that off. */
  reach?: number
  /** What a bird is drawn as. */
  shape?: "dart" | "dot"
  /** Colour of most birds. Any CSS colour. */
  color?: string
  /** Colour of about a third of the birds. */
  secondColor?: string
  /** Colour of the remaining few. */
  thirdColor?: string
  className?: string
  children?: React.ReactNode
}

type Bird = { x: number; y: number; vx: number; vy: number; shade: number; tail: Float32Array; head: number; filled: number }

const TAIL = 16

export function Flock({
  count = 150,
  speed = 1,
  size = 8,
  trail = 0.6,
  cohesion = 1,
  reach = 120,
  shape = "dart",
  color = "var(--primary)",
  secondColor = "var(--ring)",
  thirdColor = "var(--foreground)",
  className,
  children,
}: FlockProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const birds = React.useRef<Bird[]>([])
  const clock = React.useRef(0)
  const beat = React.useRef(0)

  // One step of the flocking rules: match neighbours, pull to their centre,
  // keep a little room, follow the lure, leave the pointer.
  const step = (stage: Stage, dt: number, time: number) => {
    const { width, height, pointer } = stage
    const flock = birds.current
    const top = 1.9
    // Bigger birds keep more room.
    const near = Math.max(18, size * 2.3)
    const see = near * 2.2
    const lureX = width * (0.5 + 0.34 * Math.sin(time * 0.23))
    const lureY = height * (0.5 + 0.3 * Math.sin(time * 0.31 + 1.3))
    const lureReach = Math.max(width, height) * 0.5
    for (const a of flock) {
      let mx = 0
      let my = 0
      let cx = 0
      let cy = 0
      let sx = 0
      let sy = 0
      let n = 0
      for (const b of flock) {
        if (a === b) continue
        const dx = b.x - a.x
        const dy = b.y - a.y
        const d2 = dx * dx + dy * dy
        if (d2 > see * see) continue
        mx += b.vx
        my += b.vy
        cx += b.x
        cy += b.y
        if (d2 < near * near && d2 > 0.0001) {
          const d = Math.sqrt(d2)
          sx -= dx / d
          sy -= dy / d
        }
        n++
      }
      if (n) {
        a.vx += ((mx / n - a.vx) * 0.045 * cohesion + (cx / n - a.x) * 0.0007 * cohesion + sx * 0.065) * dt
        a.vy += ((my / n - a.vy) * 0.045 * cohesion + (cy / n - a.y) * 0.0007 * cohesion + sy * 0.065) * dt
      }
      const lx = lureX - a.x
      const ly = lureY - a.y
      const ld = Math.hypot(lx, ly) || 1
      if (ld < lureReach) {
        const pull = (1 - ld / lureReach) * 0.035 * dt
        a.vx += (lx / ld) * pull
        a.vy += (ly / ld) * pull
      }
      if (reach > 0 && pointer.inside) {
        const dx = a.x - pointer.x
        const dy = a.y - pointer.y
        const d = Math.hypot(dx, dy)
        if (d < reach && d > 0) {
          const push = (1 - d / reach) * 0.7 * dt
          a.vx += (dx / d) * push
          a.vy += (dy / d) * push
        }
      }
      const pace = Math.hypot(a.vx, a.vy) || 1
      const want = Math.min(Math.max(pace, 0.9), top)
      a.vx = (a.vx / pace) * want
      a.vy = (a.vy / pace) * want
      a.x += a.vx * dt
      a.y += a.vy * dt
      let wrapped = false
      if (a.x < -10) (a.x += width + 20), (wrapped = true)
      else if (a.x > width + 10) (a.x -= width + 20), (wrapped = true)
      if (a.y < -10) (a.y += height + 20), (wrapped = true)
      else if (a.y > height + 10) (a.y -= height + 20), (wrapped = true)
      if (wrapped) a.filled = 0
    }
  }

  // Drop a tail point behind every bird.
  const mark = () => {
    for (const a of birds.current) {
      a.head = (a.head + 1) % TAIL
      a.tail[a.head * 2] = a.x
      a.tail[a.head * 2 + 1] = a.y
      if (a.filled < TAIL) a.filled++
    }
  }

  useCanvas(
    canvas,
    {
      setup(stage) {
        // Keep the flock across resizes and theme changes; only top it up.
        const flock = birds.current
        const random = seeded(count * 13 + 5)
        if (flock.length > count) flock.length = count
        const fresh = flock.length === 0
        while (flock.length < count) {
          const angle = random() * Math.PI * 2
          const pace = 0.9 + random() * 0.8
          const pick = random()
          flock.push({
            x: random() * stage.width,
            y: random() * stage.height,
            vx: Math.cos(angle) * pace,
            vy: Math.sin(angle) * pace,
            shade: pick < 0.56 ? 0 : pick < 0.88 ? 1 : 2,
            tail: new Float32Array(TAIL * 2),
            head: 0,
            filled: 0,
          })
        }
        // Fly ahead unseen, so the first frame (and the still one) is a flock, not noise.
        if (fresh)
          for (let i = 0; i < 260; i++) {
            step(stage, 1.4, i * 0.03)
            if (i % 2) mark()
          }
      },
      frame(stage, _time, delta) {
        const { ctx, width, height } = stage
        if (!stage.still) {
          clock.current += delta * speed
          // Two half steps keep fast settings smooth.
          const dt = Math.min(delta * 60, 3) * speed * 0.5
          step(stage, dt, clock.current)
          step(stage, dt, clock.current)
          beat.current += delta * 60 * speed
          if (beat.current >= 2.6) {
            beat.current = 0
            mark()
          }
        }
        const shades: Rgb[] = [stage.color(color), stage.color(secondColor), stage.color(thirdColor)]
        ctx.clearRect(0, 0, width, height)
        ctx.lineCap = "round"
        const reachBack = Math.round(TAIL * Math.min(Math.max(trail, 0), 1))
        for (const bird of birds.current) {
          const shade = shades[bird.shade]
          const angle = Math.atan2(bird.vy, bird.vx)
          // The tail: older points fainter and thinner.
          const points = Math.min(reachBack, bird.filled)
          ctx.lineCap = "butt"
          let fromX = bird.x
          let fromY = bird.y
          for (let i = 0; i < points; i++) {
            const at = (bird.head - i + TAIL) % TAIL
            const toX = bird.tail[at * 2]
            const toY = bird.tail[at * 2 + 1]
            const fade = 1 - i / reachBack
            ctx.strokeStyle = rgba(shade, 0.5 * fade * fade)
            ctx.lineWidth = Math.max(0.6, size * 0.36 * fade)
            ctx.beginPath()
            ctx.moveTo(fromX, fromY)
            ctx.lineTo(toX, toY)
            ctx.stroke()
            fromX = toX
            fromY = toY
          }
          // The glow is a soft disc under the bird, not a canvas shadow.
          ctx.fillStyle = rgba(shade, 0.16)
          ctx.beginPath()
          ctx.arc(bird.x, bird.y, size * 0.95, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = rgba(shade, 0.96)
          ctx.beginPath()
          if (shape === "dot") ctx.arc(bird.x, bird.y, size * 0.3, 0, Math.PI * 2)
          else {
            const cos = Math.cos(angle)
            const sin = Math.sin(angle)
            const nose = size * 0.62
            const back = size * 0.38
            const wing = size * 0.3
            ctx.moveTo(bird.x + cos * nose, bird.y + sin * nose)
            ctx.lineTo(bird.x - cos * back - sin * wing, bird.y - sin * back + cos * wing)
            ctx.lineTo(bird.x - cos * back * 0.45, bird.y - sin * back * 0.45)
            ctx.lineTo(bird.x - cos * back + sin * wing, bird.y - sin * back - cos * wing)
            ctx.closePath()
          }
          ctx.fill()
        }
      },
    },
    [count, color, secondColor, thirdColor, size]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
