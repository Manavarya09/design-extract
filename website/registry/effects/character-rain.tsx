"use client"

// designlang effects: Character rain.
// Adapted from Eldora UI (hacker-background.tsx), https://github.com/karthikmudunuri/eldoraui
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
// Changes: colours from theme variables, each drop drawn with its own fading
// tail on a clear canvas (no black wash), lit heads, sized to its box instead of
// the window, seeded start, a still frame for reduced motion, pauses off screen.

import * as React from "react"

import { cn } from "@/lib/utils"

import { rgba, seeded, useCanvas } from "./lib/fx"

const SETS = {
  mixed: "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&/<>=+*?$",
  letters: "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
  digits: "0123456789",
  binary: "01",
  symbols: "#%&/\\<>=+*?!$@^~|:;",
}

export type CharacterRainProps = {
  /** Size of a character, in pixels. */
  size?: number
  /** How fast the drops fall: 1 is the designed pace. */
  speed?: number
  /** Drops per column: below 1 leaves some columns empty. */
  density?: number
  /** Length of the tail behind each drop, in characters. */
  tail?: number
  /** What the characters are drawn from. */
  glyphs?: keyof typeof SETS
  /** How much light the leading character gives off, from 0 to 1. */
  glow?: number
  /** Colour of the tails. Any CSS colour. */
  color?: string
  /** Colour of the leading character of each drop. */
  headColor?: string
  className?: string
  children?: React.ReactNode
}

type Drop = { column: number; row: number; pace: number; reach: number; depth: number; salt: number }

const hash = (a: number, b: number) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453
  return s - Math.floor(s)
}

export function CharacterRain({
  size = 18,
  speed = 1,
  density = 1,
  tail = 18,
  glyphs = "mixed",
  glow = 0.7,
  color = "var(--primary)",
  headColor = "var(--ring)",
  className,
  children,
}: CharacterRainProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const drops = React.useRef<Drop[]>([])

  useCanvas(
    canvas,
    {
      stillAt: 3,
      setup(stage) {
        const columns = Math.max(1, Math.ceil(stage.width / size))
        const rows = Math.ceil(stage.height / size)
        const random = seeded(columns * 31 + rows)
        const count = Math.max(1, Math.round(columns * density))
        drops.current = Array.from({ length: count }, (_, i) => ({
          // Past one a column the extra drops land on scattered columns.
          column: i < columns ? i : Math.floor(random() * columns),
          row: random() * (rows + tail) - tail * 0.3,
          pace: 7 + random() * 12,
          reach: 0.55 + random() * 0.9,
          depth: 0.45 + random() * 0.55,
          salt: random() * 1000,
        }))
      },
      frame(stage, time, delta) {
        const { ctx, width, height } = stage
        const body = stage.color(color)
        const lead = stage.color(headColor)
        const set = SETS[glyphs] || SETS.mixed
        const rows = Math.ceil(height / size)
        const columns = Math.max(1, Math.ceil(width / size))
        const inset = (width - columns * size) / 2 + size / 2
        ctx.clearRect(0, 0, width, height)
        ctx.font = `600 ${size}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        for (const drop of drops.current) {
          const length = Math.max(2, Math.round(tail * drop.reach))
          if (!stage.still) {
            drop.row += drop.pace * speed * delta
            if (drop.row - length > rows) {
              drop.row = -Math.random() * rows * 0.6
              drop.pace = 7 + Math.random() * 12
              drop.depth = 0.45 + Math.random() * 0.55
            }
          }
          const head = Math.floor(drop.row)
          const x = inset + drop.column * size
          for (let i = 0; i < length; i++) {
            const row = head - i
            if (row < 0) break
            if (row > rows) continue
            // A character holds for a while, then changes; each cell keeps its own beat.
            const beat = Math.floor(time * 1.6 + hash(drop.column, row) * 9)
            const glyph = set[Math.floor(hash(drop.column * 3.1 + beat, row + drop.salt) * set.length)]
            const y = row * size + size / 2
            if (i === 0) {
              ctx.shadowColor = rgba(lead, glow)
              ctx.shadowBlur = size * 0.9 * glow
              ctx.fillStyle = rgba(lead, 0.55 + 0.45 * drop.depth)
              ctx.fillText(glyph, x, y)
              ctx.shadowBlur = 0
            } else {
              const fade = 1 - i / length
              ctx.fillStyle = rgba(body, fade ** 1.4 * drop.depth)
              ctx.fillText(glyph, x, y)
            }
          }
        }
      },
    },
    [size, density, tail, color, headColor]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
