"use client"

// designlang effects: Flicker squares.
// Adapted from Magic UI (flickering-grid.tsx), https://github.com/magicuidesign/magicui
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
// Changes: colours from theme variables; a second colour for sparks; slow clouds shape the brightness; lights near the
// pointer; fades at the edges; repeatable still frame for reduced motion; pauses off screen; drawn in CSS pixels.
// A background of small squares, each at its own brightness, re-rolled at
// random so the field flickers. Slow clouds of light drift across it and a
// few squares spark in a second colour.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, noise2, rgba, seeded, useCanvas } from "./lib/fx"

export type FlickerSquaresProps = {
  /** Side of one square, in pixels. */
  squareSize?: number
  /** Space between squares, in pixels. */
  gap?: number
  /** How often a square re-rolls its brightness: the chance each second. */
  flicker?: number
  /** Brightness of the brightest squares, 0 to 1. */
  maxOpacity?: number
  /** Share of squares that light in the second colour, 0 to 1. */
  sparks?: number
  /** Colour of the squares. Any CSS colour. */
  color?: string
  /** Colour of the sparks and of squares near the pointer. */
  sparkColor?: string
  /** Fade the field out toward the edges. */
  fade?: boolean
  className?: string
  children?: React.ReactNode
}

type Field = { cols: number; rows: number; share: number; level: Float32Array; spark: Uint8Array; random: () => number }

export function FlickerSquares({
  squareSize = 4,
  gap = 6,
  flicker = 0.3,
  maxOpacity = 0.6,
  sparks = 0.05,
  color = "var(--primary)",
  sparkColor = "var(--ring)",
  fade = true,
  className,
  children,
}: FlickerSquaresProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const field = React.useRef<Field | null>(null)
  const near = React.useRef(0)

  useCanvas(
    canvas,
    {
      setup(stage) {
        const step = Math.max(2, squareSize + gap)
        const cols = Math.ceil(stage.width / step)
        const rows = Math.ceil(stage.height / step)
        const old = field.current
        if (old && old.cols === cols && old.rows === rows && old.share === sparks) return
        const random = seeded(2311)
        const level = new Float32Array(cols * rows)
        const spark = new Uint8Array(cols * rows)
        for (let i = 0; i < level.length; i++) {
          level[i] = random()
          spark[i] = random() < sparks ? 1 : 0
        }
        field.current = { cols, rows, share: sparks, level, spark, random }
      },
      frame(stage, time, delta) {
        const grid = field.current
        if (!grid) return
        const { ctx, width, height, pointer } = stage
        const { cols, rows, level, spark, random } = grid
        const step = Math.max(2, squareSize + gap)
        const base = stage.color(color)
        const lit = stage.color(sparkColor)
        const chance = flicker * delta
        near.current += ((pointer.inside ? 1 : 0) - near.current) * (1 - Math.exp(-delta * 6))
        const offsetX = (width - (cols * step - gap)) / 2
        const offsetY = (height - (rows * step - gap)) / 2
        const halo = Math.min(gap, squareSize) * 0.6
        const glowing = halo >= 1
        ctx.clearRect(0, 0, width, height)
        // Two passes, one per colour, so the fill style is set twice a frame.
        for (let pass = 0; pass < 2; pass++) {
          ctx.fillStyle = rgba(pass ? lit : base)
          for (let col = 0; col < cols; col++) {
            const x = offsetX + col * step
            const u = (x + squareSize / 2) / width - 0.5
            for (let row = 0; row < rows; row++) {
              const i = col * rows + row
              if (pass === 0 && chance > 0 && random() < chance) {
                level[i] = random()
                spark[i] = random() < sparks ? 1 : 0
              }
              const y = offsetY + row * step
              let touch = 0
              if (near.current > 0.01) {
                const distance = Math.hypot(x - pointer.x, y - pointer.y)
                touch = Math.max(0, 1 - distance / 150) ** 2 * near.current
              }
              const isSpark = spark[i] === 1 || touch > 0.35
              if ((pass === 1) !== isSpark) continue
              const cloud = noise2(col * 0.09 + time * 0.22, row * 0.09 - time * 0.13)
              // A band of light that crosses the field on the diagonal.
              const band = Math.max(0, Math.sin((x + y * 0.6) * 0.006 - time * 0.9)) ** 10
              let alpha = level[i] * maxOpacity * (0.16 + 1.5 * cloud * cloud * cloud + 0.7 * band)
              if (spark[i] === 1) alpha = maxOpacity * (0.5 + 0.5 * level[i]) * (0.45 + 0.55 * cloud + 0.4 * band)
              alpha += touch * 0.8
              if (fade) {
                const v = (y + squareSize / 2) / height - 0.5
                alpha *= clamp(1.25 - (u * u + v * v) * 3.4)
              }
              if (alpha < 0.012) continue
              alpha = Math.min(1, alpha)
              if (pass === 1 && glowing) {
                ctx.globalAlpha = alpha * 0.22
                ctx.fillRect(x - halo, y - halo, squareSize + halo * 2, squareSize + halo * 2)
              }
              ctx.globalAlpha = alpha
              ctx.fillRect(x, y, squareSize, squareSize)
            }
          }
        }
        ctx.globalAlpha = 1
      },
    },
    [squareSize, gap, flicker, maxOpacity, sparks, color, sparkColor, fade]
  )

  return (
    <div className={cn("relative isolate overflow-hidden bg-background", className)}>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 -z-10 size-full" />
      {children}
    </div>
  )
}
