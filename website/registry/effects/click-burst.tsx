"use client"

// designlang effects: Click burst.
// Written for the library; no third-party code.
// A wrapper: a click anywhere inside it throws a short burst from the point
// of the click, as radiating lines, dots, small rings or tumbling squares.
// Pressing Enter or Space on a focused control bursts from its centre. All of
// it is drawn on one canvas over the wrapper, which only runs while a burst
// is in the air. Bursts are clipped to the wrapper, so give it some room.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, rgba, useCanvas, useReducedMotion } from "./lib/fx"

type Piece = {
  x: number
  y: number
  angle: number
  gap: number
  reach: number
  from: number
  scale: number
  spin: number
  turn: number
  tone: number
  age: number
  life: number
}

/** What `ref` gives you, to fire a burst from your own code. */
export type ClickBurstHandle = {
  /** A burst at a point in the window (clientX, clientY); the centre of the wrapper when left out. */
  burst: (clientX?: number, clientY?: number) => void
  /** A burst that starts at the edges of an element and flies outward from it. */
  burstAround: (element: Element) => void
}

export type ClickBurstProps = {
  /** What is thrown. */
  shape?: "lines" | "dots" | "rings" | "squares"
  /** How many pieces in one burst. */
  count?: number
  /** How far they travel, in pixels. */
  distance?: number
  /** Size of a piece, in pixels. */
  size?: number
  /** Seconds a burst lasts. */
  duration?: number
  /** Pull downward on dots and squares: 0 is none. */
  gravity?: number
  /** Colour of half the pieces. Any CSS colour. */
  color?: string
  /** Colour of the other half. Squares add the text colour as a third. */
  accent?: string
  /** A handle with burst(), for firing one without a click. */
  ref?: React.Ref<ClickBurstHandle>
  className?: string
  children?: React.ReactNode
}

const FALL = 620 // pixels a second squared, at gravity 1
const fadeOut = (t: number) => {
  const u = clamp((t - 0.5) / 0.5)
  return 1 - u * u * (3 - 2 * u)
}
const easeOut = (t: number) => 1 - (1 - t) ** 3

export function ClickBurst({
  shape = "lines",
  count = 14,
  distance = 90,
  size = 6,
  duration = 0.8,
  gravity = 0.6,
  color = "var(--primary)",
  accent = "var(--ring)",
  ref,
  className,
  children,
}: ClickBurstProps) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()
  const pieces = React.useRef<Piece[]>([])
  const [alive, setAlive] = React.useState(false)

  const burst = React.useCallback(
    (clientX?: number, clientY?: number, around?: Element) => {
      const el = canvas.current
      if (!el || reduced) return
      const box = el.getBoundingClientRect()
      const edge = around?.getBoundingClientRect()
      // A round control throws from its circle, not from the corners of its box.
      const round = !!around && !!edge && parseFloat(getComputedStyle(around).borderTopLeftRadius) >= Math.min(edge.width, edge.height) / 2 - 1 && Math.abs(edge.width - edge.height) < 2
      const x = edge ? edge.left + edge.width / 2 - box.left : clientX === undefined ? box.width / 2 : clientX - box.left
      const y = edge ? edge.top + edge.height / 2 - box.top : clientY === undefined ? box.height / 2 : clientY - box.top
      const n = Math.round(clamp(count, 1, 80))
      const start = Math.random() * Math.PI * 2
      const loose = shape === "dots" || shape === "squares"
      for (let i = 0; i < n; i++) {
        // Evenly round the circle, then nudged, so a burst never looks lopsided.
        const angle = start + ((i + (Math.random() - 0.5) * (loose ? 0.9 : 0.35)) / n) * Math.PI * 2
        // Around an element, each piece starts where its path leaves the box.
        const from = edge && round
          ? edge.width / 2 + 5
          : edge
          ? Math.min(edge.width / 2 / Math.max(Math.abs(Math.cos(angle)), 0.001), edge.height / 2 / Math.max(Math.abs(Math.sin(angle)), 0.001)) + 5
          : 8
        pieces.current.push({
          x,
          y,
          angle,
          gap: (Math.PI * 2) / n,
          from,
          reach: distance * (loose ? 0.45 + Math.random() * 0.55 : 0.8 + Math.random() * 0.2),
          scale: loose ? 0.6 + Math.random() * 0.6 : 1,
          spin: (Math.random() - 0.5) * 14,
          turn: Math.random() * Math.PI,
          tone: i % 4,
          age: 0,
          life: Math.max(0.1, duration) * (loose ? 0.8 + Math.random() * 0.2 : 1),
        })
      }
      // Never more than a few bursts' worth at once.
      if (pieces.current.length > 480) pieces.current.splice(0, pieces.current.length - 480)
      setAlive(true)
    },
    [reduced, count, distance, duration, shape]
  )

  React.useImperativeHandle(ref, () => ({ burst: (x, y) => burst(x, y), burstAround: (element) => burst(undefined, undefined, element) }), [burst])

  useCanvas(
    canvas,
    {
      paused: !alive,
      frame(stage, _time, delta) {
        const { ctx, width, height } = stage
        ctx.clearRect(0, 0, width, height)
        if (stage.still) return
        const tones = [stage.color(color), stage.color(accent), stage.color(color), stage.color("var(--foreground)")]
        const list = pieces.current
        let kept = 0
        for (const p of list) {
          p.age += delta
          const t = p.age / p.life
          if (t >= 1) continue
          list[kept++] = p
          const main = tones[shape === "squares" ? p.tone : p.tone % 2]
          const out = easeOut(t)
          const dx = Math.cos(p.angle)
          const dy = Math.sin(p.angle)
          if (shape === "lines") {
            // A streak whose tail catches up with its head.
            const head = p.from + p.reach * out
            const tail = p.from + p.reach * easeOut(clamp((t - 0.3) / 0.7))
            ctx.strokeStyle = rgba(main, 1 - t ** 4)
            ctx.lineWidth = Math.max(1.5, size / 2.4)
            ctx.lineCap = "round"
            ctx.beginPath()
            ctx.moveTo(p.x + dx * tail, p.y + dy * tail)
            ctx.lineTo(p.x + dx * head, p.y + dy * head)
            ctx.stroke()
            // A spark between each pair of streaks, thrown a little further.
            const between = p.angle + p.gap / 2
            const far = p.from + p.reach * 1.25 * easeOut(clamp(t * 1.15))
            ctx.fillStyle = rgba(tones[(p.tone + 1) % 2], fadeOut(t))
            ctx.beginPath()
            ctx.arc(p.x + Math.cos(between) * far, p.y + Math.sin(between) * far, Math.max(1, (size / 3) * (1 - 0.6 * t)), 0, Math.PI * 2)
            ctx.fill()
            continue
          }
          if (shape === "rings") {
            ctx.strokeStyle = rgba(main, fadeOut(t))
            ctx.lineWidth = Math.max(1, size / 5)
            ctx.beginPath()
            ctx.arc(p.x + dx * (p.from + p.reach * out), p.y + dy * (p.from + p.reach * out), size * (0.35 + 0.75 * out), 0, Math.PI * 2)
            ctx.stroke()
            continue
          }
          const drop = 0.5 * gravity * FALL * p.age * p.age
          const px = p.x + dx * (p.from - 8 + p.reach * out)
          const py = p.y + dy * (p.from - 8 + p.reach * out) + drop
          if (shape === "dots") {
            ctx.fillStyle = rgba(main, fadeOut(t))
            ctx.beginPath()
            ctx.arc(px, py, Math.max(0.5, (size / 2) * p.scale * (1 - 0.5 * t)), 0, Math.PI * 2)
            ctx.fill()
            continue
          }
          // Squares tumble: they turn, and flatten as they flip over.
          const side = size * p.scale
          ctx.save()
          ctx.translate(px, py)
          ctx.rotate(p.turn + p.spin * p.age)
          ctx.scale(1, Math.cos(p.turn + p.spin * 1.6 * p.age))
          ctx.fillStyle = rgba(main, fadeOut(t))
          ctx.fillRect(-side / 2, -side / 2, side, side)
          ctx.restore()
        }
        list.length = kept
        if (!kept) setAlive(false)
      },
    },
    [shape, size, gravity, color, accent]
  )

  const onClick = (event: React.MouseEvent<HTMLDivElement>) => {
    // A click made from the keyboard carries no position: burst from round the control.
    if (event.detail === 0) burst(undefined, undefined, event.target as Element)
    else burst(event.clientX, event.clientY)
  }

  return (
    <div className={cn("relative", className)} onClick={onClick}>
      {children}
      <canvas ref={canvas} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full" />
    </div>
  )
}
