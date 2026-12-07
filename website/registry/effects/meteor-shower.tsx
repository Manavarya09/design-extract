"use client"

// designlang effects: Meteor shower.
// Adapted from Magic UI (meteors.tsx), https://github.com/magicuidesign/magicui
//
// MIT License
// Copyright (c) Magic UI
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
// Changes: drawn on one canvas instead of one element per meteor; colours from theme variables; depth, glow and a
// lit head added; repeatable placement so server and browser agree; one still frame for reduced motion; pauses off screen.
// Streaks of light fall across the element at one angle, each with a bright
// head and a tail that fades behind it. Near ones are larger and faster.

import * as React from "react"

import { cn } from "@/lib/utils"

import { rgba, seeded, useCanvas } from "./lib/fx"

export type MeteorShowerProps = {
  /** How many meteors are in the cycle. */
  count?: number
  /** Direction of travel, in degrees: 0 is to the right, 90 is straight down. */
  angle?: number
  /** How fast they fall. 1 crosses the element in two to seven seconds. */
  speed?: number
  /** Length of the tail of the nearest meteors, in pixels. */
  tail?: number
  /** Thickness of the nearest meteors, in pixels. */
  size?: number
  /** Colour of the tail. Any CSS colour. */
  color?: string
  /** Colour of the head and its glow. */
  headColor?: string
  className?: string
  children?: React.ReactNode
}

type Meteor = { across: number; offset: number; duration: number; rest: number; depth: number }

export function MeteorShower({
  count = 20,
  angle = 145,
  speed = 1,
  tail = 180,
  size = 2,
  color = "var(--primary)",
  headColor = "var(--ring)",
  className,
  children,
}: MeteorShowerProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)

  // Each meteor keeps its lane, pace and pause for good, so the picture is the
  // same on the server, in the browser and in the still frame.
  const meteors = React.useMemo<Meteor[]>(() => {
    const random = seeded(7919)
    return Array.from({ length: Math.max(0, Math.round(count)) }, () => ({
      across: random(),
      offset: random(),
      duration: 2 + random() * 5,
      rest: 0.2 + random() * 1.6,
      depth: 0.45 + random() * 0.55,
    }))
  }, [count])

  useCanvas(
    canvas,
    {
      stillAt: 6.4,
      frame(stage, time) {
        const { ctx, width, height } = stage
        const body = stage.color(color)
        const head = stage.color(headColor)
        const turn = (angle * Math.PI) / 180
        const dx = Math.cos(turn)
        const dy = Math.sin(turn)
        // The lanes are spread along the line square to the direction of
        // travel, wide enough to cover the element from any angle.
        const span = Math.abs(dx) * height + Math.abs(dy) * width
        const reach = Math.abs(dx) * width + Math.abs(dy) * height
        ctx.clearRect(0, 0, width, height)
        ctx.lineCap = "butt"
        for (const meteor of meteors) {
          const length = tail * meteor.depth
          const period = meteor.duration + meteor.rest
          const at = (time * speed * (0.6 + meteor.depth * 0.6) + meteor.offset * period) % period
          if (at > meteor.duration) continue
          const progress = at / meteor.duration
          const along = (progress - 0.5) * (reach + length * 2) + length * 0.5
          const side = (meteor.across - 0.5) * span
          const x = width / 2 + dx * along - dy * side
          const y = height / 2 + dy * along + dx * side
          // Full strength for most of the fall, then it burns out.
          const life = Math.min(1, progress / 0.08) * (progress > 0.7 ? 1 - (progress - 0.7) / 0.3 : 1)
          const alpha = life * (0.35 + meteor.depth * 0.65)
          if (alpha <= 0.01) continue
          const thick = Math.max(0.6, size * meteor.depth)
          const tx = x - dx * length
          const ty = y - dy * length
          const fade = ctx.createLinearGradient(x, y, tx, ty)
          fade.addColorStop(0, rgba(head, alpha))
          fade.addColorStop(0.12, rgba(body, alpha * 0.9))
          fade.addColorStop(1, rgba(body, 0))
          // A soft wide trail under a tail that tapers to nothing.
          ctx.strokeStyle = fade
          ctx.globalAlpha = 0.16
          ctx.lineWidth = thick * 5
          ctx.beginPath()
          ctx.moveTo(x - dx * thick * 2.5, y - dy * thick * 2.5)
          ctx.lineTo(tx, ty)
          ctx.stroke()
          ctx.globalAlpha = 1
          ctx.fillStyle = fade
          ctx.beginPath()
          ctx.moveTo(x + dy * thick * 0.6, y - dx * thick * 0.6)
          ctx.lineTo(tx, ty)
          ctx.lineTo(x - dy * thick * 0.6, y + dx * thick * 0.6)
          ctx.closePath()
          ctx.fill()
          const halo = thick * 7
          const glow = ctx.createRadialGradient(x, y, 0, x, y, halo)
          glow.addColorStop(0, rgba(head, alpha * 0.55))
          glow.addColorStop(1, rgba(head, 0))
          ctx.fillStyle = glow
          ctx.beginPath()
          ctx.arc(x, y, halo, 0, Math.PI * 2)
          ctx.fill()
          ctx.fillStyle = rgba(head, alpha)
          ctx.beginPath()
          ctx.arc(x, y, thick * 0.9, 0, Math.PI * 2)
          ctx.fill()
        }
      },
    },
    [meteors, angle, speed, tail, size, color, headColor]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
