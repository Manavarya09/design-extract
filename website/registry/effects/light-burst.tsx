"use client"

// designlang effects: Light burst.
// Adapted from Animata (light-burst.tsx), https://github.com/codse/animata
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
// Changes: drawn on a 2D canvas (scaled copies of the text under a ray mask)
// instead of a WebGL shader, two theme colours in place of the RGB split, text
// may wrap, idle drift, a still frame for reduced motion, pauses off screen.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, rgba, useCanvas, type Stage } from "./lib/fx"

export type LightBurstProps = {
  text?: string
  /** How far the light streaks out from the letters, from 0 to 1. */
  spread?: number
  /** How many rays the light breaks into around the circle. */
  rays?: number
  /** How bright the streaks are. */
  intensity?: number
  /** How fast the rays shift and the source drifts: 0 holds them still. */
  speed?: number
  /** The source of the light follows the pointer while it is over the block. */
  follow?: boolean
  /** Colour of the light close to the letters. Any CSS colour. */
  color?: string
  /** Colour the light turns to as it travels out. */
  outerColor?: string
  /** The element the text is rendered as, so a heading stays a heading. */
  as?: React.ElementType
  /** Classes for the block: its size and padding. */
  className?: string
  /** Classes for the text: its size and weight. */
  textClassName?: string
}

const STEPS = 40
// The light is soft, so it is drawn at a fraction of the screen's sharpness.
const SHARPNESS = 0.5
const hash = (n: number) => {
  const s = Math.sin(n * 12.9898) * 43758.5453
  return s - Math.floor(s)
}

export function LightBurst({
  text = "Booked in seconds",
  spread = 0.55,
  rays = 34,
  intensity = 1,
  speed = 1,
  follow = true,
  color = "var(--primary)",
  outerColor = "var(--ring)",
  as: Tag = "p",
  className,
  textClassName,
}: LightBurstProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const label = React.useRef<HTMLElement>(null)
  // The text painted once in each colour; the frame only draws scaled copies.
  const sheets = React.useRef<{ near: HTMLCanvasElement; far: HTMLCanvasElement; x: number; y: number; w: number; h: number } | null>(null)
  const source = React.useRef({ x: 0, y: 0, placed: false })
  const [fonts, setFonts] = React.useState(0)
  const words = React.useMemo(() => text.split(/\s+/).filter(Boolean), [text])

  React.useEffect(() => {
    let alive = true
    document.fonts?.ready.then(() => alive && setFonts((n) => n + 1))
    return () => {
      alive = false
    }
  }, [])

  const paint = (stage: Stage) => {
    const el = label.current
    if (!el) return
    const frame = stage.canvas.getBoundingClientRect()
    const style = getComputedStyle(el)
    // Only the box the words sit in is kept, so each copy is cheap to draw.
    const wordsIn = Array.from(el.querySelectorAll<HTMLElement>("[data-word]"))
    let left = Infinity
    let top = Infinity
    let right = -Infinity
    let bottom = -Infinity
    for (const word of wordsIn) {
      const box = word.getBoundingClientRect()
      left = Math.min(left, box.left - frame.left)
      top = Math.min(top, box.top - frame.top)
      right = Math.max(right, box.right - frame.left)
      bottom = Math.max(bottom, box.bottom - frame.top)
    }
    if (!wordsIn.length) {
      sheets.current = null
      return
    }
    const x = Math.floor(left) - 8
    const y = Math.floor(top) - 8
    const w = Math.ceil(right - left) + 16
    const h = Math.ceil(bottom - top) + 16
    const make = (css: string) => {
      const sheet = document.createElement("canvas")
      sheet.width = Math.max(1, Math.round(w * SHARPNESS))
      sheet.height = Math.max(1, Math.round(h * SHARPNESS))
      const ctx = sheet.getContext("2d")
      if (!ctx) return sheet
      ctx.scale(SHARPNESS, SHARPNESS)
      ctx.translate(-x, -y)
      ctx.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`
      if (style.letterSpacing !== "normal") (ctx as unknown as { letterSpacing: string }).letterSpacing = style.letterSpacing
      ctx.fillStyle = rgba(stage.color(css))
      ctx.textBaseline = "alphabetic"
      for (const word of wordsIn) {
        const box = word.getBoundingClientRect()
        const shown = style.textTransform === "uppercase" ? (word.textContent || "").toUpperCase() : word.textContent || ""
        const metrics = ctx.measureText(shown)
        const ascent = metrics.fontBoundingBoxAscent ?? metrics.actualBoundingBoxAscent
        const tall = ascent + (metrics.fontBoundingBoxDescent ?? metrics.actualBoundingBoxDescent)
        ctx.fillText(shown, box.left - frame.left, box.top - frame.top + (box.height - tall) / 2 + ascent)
      }
      return sheet
    }
    sheets.current = { near: make(color), far: make(outerColor), x, y, w, h }
  }

  useCanvas(
    canvas,
    {
      stillAt: 2.2,
      maxDpr: SHARPNESS,
      setup: paint,
      frame(stage, time, delta) {
        const { ctx, width, height, pointer, dpr } = stage
        const held = sheets.current
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        ctx.clearRect(0, 0, width, height)
        if (!held) return
        const t = time * speed
        // Where the light comes from: the pointer, or a slow drift round the middle.
        const at = source.current
        // It stays inside the words, so the streaks never pull apart into copies.
        const led = follow && pointer.inside && !stage.still
        const midX = held.x + held.w / 2
        const midY = held.y + held.h / 2
        const wantX = led ? clamp(pointer.x, held.x, held.x + held.w) : midX + held.w * 0.3 * Math.sin(t * 0.55)
        const wantY = led ? clamp(pointer.y, held.y + held.h * 0.25, held.y + held.h * 0.75) : midY + held.h * 0.3 * Math.cos(t * 0.41)
        const k = at.placed && !stage.still ? 1 - Math.exp(-delta * 6) : 1
        at.x += (wantX - at.x) * k
        at.y += (wantY - at.y) * k
        at.placed = true

        const grow = stage.still ? 1 : 1 - (1 - clamp(time / 0.9)) ** 3
        const reach = clamp(spread, 0, 0.92) * grow
        // On a dark page light adds up; on a light page it lies over as tint.
        const page = stage.color("var(--background)")
        const dark = page[0] * 0.3 + page[1] * 0.59 + page[2] * 0.11 < 110
        ctx.globalCompositeOperation = dark ? "lighter" : "source-over"
        // Furthest copy first, so the light nearest the letters sits on top.
        for (let i = STEPS - 1; i >= 0; i--) {
          const step = (i + 0.5) / STEPS
          const scale = 1 / (1 - reach * step)
          const weight = Math.exp(-2.2 * step) * (dark ? 0.12 : 0.15) * intensity
          ctx.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * at.x * (1 - scale), dpr * at.y * (1 - scale))
          const turn = clamp(step * 1.15) ** 1.3
          ctx.globalAlpha = clamp(weight * (1 - turn))
          if (ctx.globalAlpha > 0.003) ctx.drawImage(held.near, held.x, held.y, held.w, held.h)
          ctx.globalAlpha = clamp(weight * turn * 1.7)
          if (ctx.globalAlpha > 0.003) ctx.drawImage(held.far, held.x, held.y, held.w, held.h)
        }
        ctx.globalAlpha = 1
        ctx.globalCompositeOperation = "source-over"
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

        // Break the glow into rays: a ring of brighter and darker wedges that
        // slowly trade places, cut out of what was just drawn.
        if (typeof ctx.createConicGradient !== "function") return
        const count = Math.max(3, Math.round(rays))
        const tick = Math.floor(t * 0.35)
        const blend = t * 0.35 - tick
        const ease = blend * blend * (3 - 2 * blend)
        const mask = ctx.createConicGradient(t * 0.04, at.x, at.y)
        const none = stage.color("var(--foreground)")
        for (let i = 0; i <= count; i++) {
          const cell = i % count
          const value = lerp(hash(cell + tick * 101), hash(cell + (tick + 1) * 101), ease)
          mask.addColorStop(i / count, rgba(none, 0.06 + 0.94 * value ** 2.4))
        }
        ctx.globalCompositeOperation = "destination-in"
        ctx.fillStyle = mask
        ctx.fillRect(0, 0, width, height)
        ctx.globalCompositeOperation = "source-over"
      },
    },
    [text, color, outerColor, fonts, textClassName]
  )

  return (
    <div className={cn("relative isolate grid place-items-center overflow-hidden px-6 py-16 text-center", className)}>
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full blur-[2px]" />
      <Tag
        ref={label}
        className={cn("max-w-full text-display font-pack-display tracking-display text-balance", textClassName)}
        style={{ textShadow: `0 0 0.5em color-mix(in oklab, ${color} 55%, transparent)` }}
      >
        <span className="sr-only">{text}</span>
        <span aria-hidden="true">
          {words.map((word, i) => (
            <React.Fragment key={i}>
              {i > 0 ? " " : null}
              <span data-word="" className="inline-block whitespace-nowrap">
                {word}
              </span>
            </React.Fragment>
          ))}
        </span>
      </Tag>
    </div>
  )
}
