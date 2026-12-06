"use client"

// designlang effects: Card carousel.
// Adapted from Cult UI (three-d-carousel.tsx), https://github.com/nolly-studio/cult-ui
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
// Changes: cards drawn in code instead of fetched photos, no motion library,
// theme colours, far cards dim, card backs, previous and next buttons, sizes
// follow the container, pauses off screen, reduced motion turns in steps only.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type CardCarouselProps = {
  /** Your own cards, one per face. Leave out to get drawn sample cards. */
  items?: React.ReactNode[]
  /** How many sample cards to draw when `items` is not given. */
  count?: number
  /** Degrees a second the ring turns by itself. 0 keeps it still. */
  speed?: number
  /** Which way it turns by itself. */
  direction?: "left" | "right"
  /** Widest a card gets, in pixels. It shrinks to fit narrow containers. */
  cardWidth?: number
  /** Space between neighbouring cards, in pixels. */
  gap?: number
  /** How far the ring leans towards you, in degrees. */
  tilt?: number
  /** Show the previous and next buttons. */
  controls?: boolean
  /** First colour of the sample cards and the glow under the ring. */
  color?: string
  /** Second colour of the sample cards. */
  colorTo?: string
  className?: string
}

const TIMES = ["09:00", "09:30", "10:15", "11:00", "11:45", "13:30", "14:30", "15:15", "16:00", "16:45", "17:30", "18:00"]

/** One drawn sample card: an appointment slot, decoration only. */
function SampleCard({ index, total, color, colorTo }: { index: number; total: number; color: string; colorTo: string }) {
  const mix = total > 1 ? Math.round((index / (total - 1)) * 100) : 0
  const tone = `color-mix(in oklab, ${colorTo} ${mix}%, ${color})`
  return (
    <div className="flex size-full flex-col justify-between overflow-hidden rounded-card border border-border bg-card p-[9%] text-foreground">
      <div
        className="relative h-[42%] overflow-hidden rounded-[calc(var(--radius-card,0.75rem)*0.7)]"
        style={{ background: `linear-gradient(${120 + index * 37}deg, ${tone}, color-mix(in oklab, ${tone} 35%, var(--card)))` }}
      >
        <span className="absolute -right-[18%] -bottom-[40%] aspect-square w-[70%] rounded-full" style={{ background: `color-mix(in oklab, var(--card) 28%, transparent)` }} />
        <span className="absolute top-[14%] left-[10%] aspect-square w-[22%] rounded-full" style={{ background: `color-mix(in oklab, var(--card) 55%, transparent)` }} />
      </div>
      <div>
        <p className="text-[1.5em] leading-none font-pack-display tracking-display tabular-nums">{TIMES[index % TIMES.length]}</p>
        <span className="mt-[0.7em] block h-[0.45em] w-[78%] rounded-full bg-muted-foreground opacity-50" />
        <span className="mt-[0.45em] block h-[0.45em] w-[52%] rounded-full bg-muted-foreground opacity-30" />
      </div>
      <div className="flex items-center justify-between">
        <span className="h-[1.3em] w-[46%] rounded-full" style={{ background: `color-mix(in oklab, ${tone} 30%, var(--card))`, border: `1px solid ${tone}` }} />
        <span className="size-[0.6em] rounded-full" style={{ background: tone, boxShadow: `0 0 0.7em ${tone}` }} />
      </div>
    </div>
  )
}

export function CardCarousel({
  items,
  count = 12,
  speed = 14,
  direction = "left",
  cardWidth = 170,
  gap = 16,
  tilt = 6,
  controls = true,
  color = "var(--primary)",
  colorTo = "var(--ring)",
  className,
}: CardCarouselProps) {
  const stage = React.useRef<HTMLDivElement>(null)
  const ring = React.useRef<HTMLDivElement>(null)
  const shades = React.useRef<(HTMLSpanElement | null)[]>([])
  const reduced = useReducedMotion()
  const [grabbing, setGrabbing] = React.useState(false)
  const [front, setFront] = React.useState(0)
  const total = Math.max(3, Math.min(items ? items.length : Math.round(count), 24))
  const slice = 360 / total
  const auto = speed * (direction === "left" ? -1 : 1)
  // Rotation lives outside React; the frame loop writes it to the ring.
  const turn = React.useRef({ angle: 0, velocity: auto, goal: null as number | null, hold: 0, drag: null as null | { id: number; x: number; t: number } })

  const paint = React.useCallback(() => {
    const el = ring.current
    if (!el) return
    const { angle } = turn.current
    el.style.transform = `translateZ(calc(var(--fx-ring) * -1)) rotateX(${-tilt}deg) rotateY(${angle.toFixed(3)}deg)`
    // Cards further round the ring sit in shadow.
    for (let i = 0; i < total; i++) {
      const shade = shades.current[i]
      if (!shade) continue
      const facing = Math.cos(((i * slice + angle) * Math.PI) / 180)
      shade.style.opacity = (clamp((1 - facing) / 2) * 0.82).toFixed(3)
    }
  }, [tilt, total, slice])

  React.useEffect(() => {
    paint()
  }, [paint, reduced])

  useFrame(
    stage,
    (_time, delta) => {
      const t = turn.current
      if (t.drag) return paint()
      if (t.goal !== null) {
        t.angle += (t.goal - t.angle) * (1 - Math.exp(-delta * 9))
        if (Math.abs(t.goal - t.angle) < 0.05) {
          t.angle = t.goal
          t.goal = null
          t.hold = 1.6
          t.velocity = 0
        }
      } else if (t.hold > 0) t.hold -= delta
      else {
        // A flick coasts, then eases back to the ring's own pace.
        t.velocity += (auto - t.velocity) * (1 - Math.exp(-delta * 1.6))
        t.angle += t.velocity * delta
      }
      paint()
    },
    !reduced
  )

  const stepBy = (by: number) => {
    const t = turn.current
    const from = t.goal ?? t.angle
    const goal = (Math.round(from / slice) - by) * slice
    if (reduced) t.angle = goal
    else t.goal = goal
    const index = ((Math.round(-goal / slice) % total) + total) % total
    setFront(index)
    if (reduced) paint()
  }

  const degreesPerPixel = () => {
    const width = stage.current?.clientWidth || 600
    return 150 / width
  }
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduced || (event.pointerType === "mouse" && event.button !== 0)) return
    if ((event.target as HTMLElement).closest("button, a, input")) return
    event.currentTarget.setPointerCapture?.(event.pointerId)
    turn.current.drag = { id: event.pointerId, x: event.clientX, t: event.timeStamp }
    turn.current.goal = null
    turn.current.velocity = 0
    setGrabbing(true)
  }
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const t = turn.current
    if (!t.drag || t.drag.id !== event.pointerId) return
    const moved = (event.clientX - t.drag.x) * degreesPerPixel()
    const dt = Math.max(event.timeStamp - t.drag.t, 8) / 1000
    t.angle += moved
    t.velocity = clamp(t.velocity * 0.4 + (moved / dt) * 0.6, -520, 520)
    t.drag.x = event.clientX
    t.drag.t = event.timeStamp
  }
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const t = turn.current
    if (!t.drag || t.drag.id !== event.pointerId) return
    if (event.timeStamp - t.drag.t > 80) t.velocity = 0
    t.drag = null
    t.hold = 0
    setGrabbing(false)
  }

  const face = { width: "var(--fx-w)", height: "calc(var(--fx-w) * 1.32)" }
  const button =
    "grid size-11 place-items-center rounded-button border border-input bg-card text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
  return (
    <div
      role="group"
      aria-roledescription="carousel"
      aria-label="Cards"
      className={cn("@container relative w-full", className)}
      style={
        {
          "--fx-w": `min(${cardWidth}px, 34cqi)`,
          "--fx-ring": `calc((var(--fx-w) + ${gap}px) * ${(total / (2 * Math.PI)).toFixed(4)})`,
        } as React.CSSProperties
      }
    >
      <div
        ref={stage}
        className={cn("relative grid touch-pan-y place-items-center overflow-hidden select-none", reduced ? "" : grabbing ? "cursor-grabbing" : "cursor-grab")}
        // A leaning ring drops at the front and rises at the back; leave room for both.
        style={{ perspective: "1100px", height: `calc(var(--fx-w) * 1.32 + 3.5rem + var(--fx-ring) * ${(2.3 * Math.sin((Math.abs(tilt) * Math.PI) / 180)).toFixed(4)})` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onLostPointerCapture={onPointerUp}
      >
        {/* Light pooled on the floor under the ring. */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-[12%] bottom-[2%] h-[24%]"
          style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${color} 50%, transparent), transparent)` }}
        />
        <div
          ref={ring}
          className="relative will-change-transform"
          style={{
            ...face,
            fontSize: "calc(var(--fx-w) * 0.085)",
            transformStyle: "preserve-3d",
            transform: `translateZ(calc(var(--fx-ring) * -1)) rotateX(${-tilt}deg) rotateY(${turn.current.angle.toFixed(3)}deg)`,
          }}
        >
          {Array.from({ length: total }, (_, i) => (
            <div
              key={i}
              aria-hidden={items ? undefined : true}
              className="absolute inset-0"
              style={{ transformStyle: "preserve-3d", transform: `rotateY(${(i * slice).toFixed(3)}deg) translateZ(var(--fx-ring))` }}
            >
              <div
                className="absolute inset-0 rounded-card"
                style={{ backfaceVisibility: "hidden", boxShadow: `0 1.2em 3em -1.4em color-mix(in oklab, ${color} 80%, transparent)` }}
              >
                {items ? items[i] : <SampleCard index={i} total={total} color={color} colorTo={colorTo} />}
                <span
                  ref={(node) => {
                    shades.current[i] = node
                  }}
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-px rounded-card bg-background opacity-0"
                />
              </div>
              {/* The back of the card, seen across the ring. */}
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-card border border-border"
                style={{
                  backfaceVisibility: "hidden",
                  transform: "rotateY(180deg)",
                  background: `linear-gradient(160deg, color-mix(in oklab, ${color} 22%, var(--card)), color-mix(in oklab, var(--card) 70%, var(--background)))`,
                }}
              />
            </div>
          ))}
        </div>
      </div>
      {controls ? (
        <div className="mt-2 flex items-center justify-center gap-3">
          <button type="button" className={button} aria-label="Previous card" onClick={() => stepBy(-1)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M15 5l-7 7 7 7" />
            </svg>
          </button>
          <button type="button" className={button} aria-label="Next card" onClick={() => stepBy(1)}>
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M9 5l7 7-7 7" />
            </svg>
          </button>
          <span className="sr-only" role="status">
            Card {front + 1} of {total}
          </span>
        </div>
      ) : null}
    </div>
  )
}
