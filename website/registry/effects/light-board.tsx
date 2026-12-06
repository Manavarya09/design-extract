"use client"

// designlang effects: Light board.
// Adapted from Cult UI (lightboard.tsx), https://github.com/nolly-studio/cult-ui
//
// MIT License
// Copyright (c) 2023 Jordan-Gilliam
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
// Changes: colours from theme variables with a two-colour sweep and a glow on
// lit lights, digits and punctuation added, speed in columns a second, the
// kit's canvas (sharp, pauses off screen), reduced motion shows a still line,
// drawing on the board left out.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, rgba, useCanvas, type Rgb } from "./lib/fx"

export type LightBoardProps = {
  /** The words that scroll across. Letters, digits and simple punctuation. */
  text?: string
  /** Rows of lights. Letters are five lights tall and double from ten rows up. */
  rows?: number
  /** Width of one light, in pixels. */
  lightSize?: number
  /** Space between lights, in pixels. */
  gap?: number
  /** Columns the text moves each second. */
  speed?: number
  /** Which way the text travels. */
  direction?: "left" | "right"
  /** Hold the text still while the pointer is over the board. */
  pauseOnHover?: boolean
  /** Colour of lit lights at the left of the board. Any CSS colour. */
  color?: string
  /** Colour of lit lights at the right of the board. */
  colorTo?: string
  /** Colour of lights that are off. */
  offColor?: string
  className?: string
}

// Five-row letters, one string a row, "#" for a lit light.
const GLYPHS: Record<string, string[]> = {
  " ": ["...", "...", "...", "...", "..."],
  A: [".##.", "#..#", "####", "#..#", "#..#"],
  B: ["###.", "#..#", "###.", "#..#", "###."],
  C: [".###", "#...", "#...", "#...", ".###"],
  D: ["###.", "#..#", "#..#", "#..#", "###."],
  E: ["####", "#...", "###.", "#...", "####"],
  F: ["####", "#...", "###.", "#...", "#..."],
  G: [".###", "#...", "#.##", "#..#", ".###"],
  H: ["#..#", "#..#", "####", "#..#", "#..#"],
  I: ["###", ".#.", ".#.", ".#.", "###"],
  J: ["..##", "...#", "...#", "#..#", ".##."],
  K: ["#..#", "#.#.", "##..", "#.#.", "#..#"],
  L: ["#...", "#...", "#...", "#...", "####"],
  M: ["#...#", "##.##", "#.#.#", "#...#", "#...#"],
  N: ["#...#", "##..#", "#.#.#", "#..##", "#...#"],
  O: [".##.", "#..#", "#..#", "#..#", ".##."],
  P: ["###.", "#..#", "###.", "#...", "#..."],
  Q: [".##.", "#..#", "#..#", "#.#.", ".#.#"],
  R: ["###.", "#..#", "###.", "#.#.", "#..#"],
  S: [".###", "#...", ".##.", "...#", "###."],
  T: ["#####", "..#..", "..#..", "..#..", "..#.."],
  U: ["#..#", "#..#", "#..#", "#..#", ".##."],
  V: ["#...#", "#...#", ".#.#.", ".#.#.", "..#.."],
  W: ["#...#", "#...#", "#.#.#", "##.##", "#...#"],
  X: ["#...#", ".#.#.", "..#..", ".#.#.", "#...#"],
  Y: ["#...#", ".#.#.", "..#..", "..#..", "..#.."],
  Z: ["####", "...#", ".##.", "#...", "####"],
  "0": [".##.", "#..#", "#..#", "#..#", ".##."],
  "1": [".#.", "##.", ".#.", ".#.", "###"],
  "2": ["###.", "...#", ".##.", "#...", "####"],
  "3": ["###.", "...#", ".##.", "...#", "###."],
  "4": ["#..#", "#..#", "####", "...#", "...#"],
  "5": ["####", "#...", "###.", "...#", "###."],
  "6": [".##.", "#...", "###.", "#..#", ".##."],
  "7": ["####", "...#", "..#.", ".#..", ".#.."],
  "8": [".##.", "#..#", ".##.", "#..#", ".##."],
  "9": [".##.", "#..#", ".###", "...#", ".##."],
  ".": [".", ".", ".", ".", "#"],
  ",": ["..", "..", "..", ".#", "#."],
  ":": [".", "#", ".", "#", "."],
  "!": ["#", "#", "#", ".", "#"],
  "?": ["###.", "...#", ".##.", "....", ".#.."],
  "-": ["...", "...", "###", "...", "..."],
  "+": ["...", ".#.", "###", ".#.", "..."],
  "/": ["...#", "..#.", ".#..", "#...", "#..."],
  "'": ["#", "#", ".", ".", "."],
}

/** The whole line as columns of lights; each column is one bit per row. */
function lineColumns(text: string, scale: number): Uint8Array[] {
  const line = `${text.trim().toUpperCase().replace(/\s+/g, " ")}   `
  const columns: Uint8Array[] = []
  for (const char of line) {
    const glyph = GLYPHS[char] ?? GLYPHS[" "]
    const width = glyph[0].length
    for (let x = 0; x < width + 1; x++) {
      const column = new Uint8Array(5 * scale)
      if (x < width) for (let y = 0; y < 5; y++) if (glyph[y][x] === "#") for (let s = 0; s < scale; s++) column[y * scale + s] = 1
      // One blank column after every letter; wide lights repeat sideways.
      for (let s = 0; s < scale; s++) columns.push(column)
    }
  }
  return columns
}

export function LightBoard({
  text = "Next appointment 14:30",
  rows = 7,
  lightSize = 6,
  gap = 3,
  speed = 16,
  direction = "left",
  pauseOnHover = true,
  color = "var(--primary)",
  colorTo = "var(--ring)",
  offColor = "var(--input)",
  className,
}: LightBoardProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const travel = React.useRef(0)
  const lines = Math.max(5, Math.round(rows))
  const scale = Math.max(1, Math.floor(lines / 5))
  const pitch = Math.max(2, lightSize + gap)
  const pattern = React.useMemo(() => lineColumns(text, scale), [text, scale])
  const hasText = text.trim().length > 0

  useCanvas(
    canvas,
    {
      // The still picture starts with the first letter two columns in.
      stillAt: 0,
      frame(stage, _time, delta) {
        const { ctx, width, height, pointer } = stage
        const held = pauseOnHover && pointer.inside
        if (stage.still) travel.current = 0
        else if (!held) travel.current += delta * speed * (direction === "left" ? 1 : -1)
        const columns = Math.max(1, Math.floor((width + gap) / pitch))
        const left = (width - (columns * pitch - gap)) / 2
        const top = (height - (lines * pitch - gap)) / 2
        const pad = Math.floor((lines - 5 * scale) / 2)
        const from = stage.color(color)
        const to = stage.color(colorTo)
        const off = stage.color(offColor)
        const radius = Math.max(0.5, lightSize / 2)
        const length = pattern.length
        const shift = Math.floor(travel.current) - (stage.still ? 2 : columns)
        ctx.clearRect(0, 0, width, height)

        // Unlit lights first, in one path.
        ctx.fillStyle = rgba(off, 0.42)
        ctx.beginPath()
        for (let col = 0; col < columns; col++) {
          const x = left + col * pitch + radius
          for (let row = 0; row < lines; row++) {
            const y = top + row * pitch + radius
            ctx.moveTo(x + radius, y)
            ctx.arc(x, y, radius, 0, Math.PI * 2)
          }
        }
        ctx.fill()
        if (!hasText || !length) return

        // Lit lights: a soft halo, then the light, coloured by where it sits.
        for (let col = 0; col < columns; col++) {
          const index = (((col + shift) % length) + length) % length
          const column = pattern[index]
          // The two colours meet over the middle third, lifted a little there
          // so the blend does not go grey.
          const across = clamp(((columns > 1 ? col / (columns - 1) : 0) - 0.3) / 0.4)
          const mix = across * across * (3 - 2 * across)
          const lift = 1 + 0.25 * (1 - Math.abs(2 * mix - 1))
          const lit = [0, 1, 2].map((i) => Math.min(255, Math.round(lerp(from[i], to[i], mix) * lift))) as Rgb
          const x = left + col * pitch + radius
          for (let row = 0; row < 5 * scale; row++) {
            if (!column[row]) continue
            const y = top + (row + pad) * pitch + radius
            ctx.fillStyle = rgba(lit, 0.22)
            ctx.beginPath()
            ctx.arc(x, y, radius + Math.max(1.5, gap * 0.9), 0, Math.PI * 2)
            ctx.fill()
            ctx.fillStyle = rgba(lit, 1)
            ctx.beginPath()
            ctx.arc(x, y, radius, 0, Math.PI * 2)
            ctx.fill()
          }
        }
      },
    },
    [pattern, lines, scale, pitch, lightSize, gap, speed, direction, pauseOnHover, color, colorTo, offColor, hasText]
  )

  return (
    <div className={cn("relative w-full", className)} style={{ height: lines * pitch - gap }}>
      <span className="sr-only">{text}</span>
      <canvas ref={canvas} aria-hidden="true" className="absolute inset-0 size-full" />
    </div>
  )
}
