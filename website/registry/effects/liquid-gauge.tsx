"use client"

// designlang effects: Liquid gauge.
// Adapted from Kokonut UI (liquid-gauge.tsx), https://github.com/kokonut-labs/kokonutui
//
// MIT License
// Copyright (c) 2025 kokonutUI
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
// Changes: colours from theme variables (no warning red: near full the rim
// glows instead), sizes in em so it scales, the kit's frame loop (pauses off
// screen), reduced motion moves the level at once with a flat surface.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type LiquidGaugeProps = {
  /** Controlled fill, 0 to 100. */
  value?: number
  /** Starting fill when not controlled. */
  defaultValue?: number
  /** Called with the new fill when the person drags or uses the keys. */
  onValueChange?: (value: number) => void
  /** Show the level only; no dragging, no keys. */
  readOnly?: boolean
  /** The name of what is being measured. */
  label?: string
  /** Capacity shown under the number, in `unit`. */
  total?: number
  /** Unit for the capacity. */
  unit?: string
  /** From this fill on, the gauge says it is almost full and the rim glows. */
  warnAt?: number
  /** How lively the surface is: 0 is flat, 1 is water, 2 is choppy. */
  slosh?: number
  /** Colour of the liquid. Text inside it uses the accent's ink colour. */
  color?: string
  /** Colour of the bright band on the surface and of the bubbles' rim. */
  rimColor?: string
  className?: string
}

// The surface is a row of columns joined by springs. Each column bobs
// around the fill line and pulls on its neighbours, so a push travels.
const COLUMNS = 28
const STEP = 1 / 120
const SPREAD = 2600
const RESTORE = 18
const SURFACE_DAMPING = 2.2
// The fill line follows the value on an underdamped spring, so a big change
// overshoots a little and settles, like a poured glass.
const LEVEL_STIFFNESS = 90
const LEVEL_DAMPING = 11
const SLOSH = 4.5
const STIR = 20
const MAX_WAVE = 26
const RIM = 4
const BUBBLES = 12
const BUBBLE_RATE = 0.08
const REST_EPSILON = 0.02

type Bubble = { x: number; y: number; r: number; speed: number; phase: number; alive: boolean }

function surfacePolygon(heights: Float64Array, levelY: number, width: number, height: number, lift: number) {
  let points = ""
  for (let i = 0; i < COLUMNS; i++) {
    const x = (i / (COLUMNS - 1)) * width
    const y = clamp(levelY + heights[i] - lift, -40, height + 40)
    points += `${x.toFixed(1)}px ${y.toFixed(1)}px,`
  }
  return `polygon(${points}${width}px ${height + 40}px,0px ${height + 40}px)`
}

function flatPolygon(value: number, lift = 0) {
  const top = 100 - value
  return `polygon(0% calc(${top}% - ${lift}px),100% calc(${top}% - ${lift}px),100% 100%,0% 100%)`
}

function GaugeText({
  label,
  status,
  value,
  used,
  total,
  unit,
  percentRef,
  usedRef,
}: {
  label: string
  status: string
  value: number
  used: string
  total: number
  unit: string
  percentRef: (node: HTMLSpanElement | null) => void
  usedRef: (node: HTMLSpanElement | null) => void
}) {
  return (
    <>
      <div className="absolute inset-x-0 top-0 p-[1.5em]">
        <p className="text-[0.875em] font-medium">{label}</p>
        <p className="mt-[0.15em] text-[3.75em] leading-none font-pack-display tracking-display tabular-nums">
          <span ref={percentRef}>{Math.round(value)}</span>
          <span className="ml-[0.05em] text-[0.5em] opacity-70">%</span>
        </p>
        <p className="mt-[0.4em] text-[0.875em] tabular-nums opacity-80">
          <span ref={usedRef}>{used}</span> of {total} {unit} used
        </p>
      </div>
      <p className="absolute bottom-[1.5em] left-[1.5em] text-[0.875em] font-medium">{status}</p>
      {/* Every ten percent, a short tick on the right wall. */}
      <div className="absolute inset-y-0 right-0 w-[1em]">
        {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((mark) => (
          <span
            key={mark}
            className={cn("absolute right-0 h-px bg-current opacity-40", mark === 50 ? "w-[0.75em]" : "w-[0.4em]")}
            style={{ top: `${100 - mark}%` }}
          />
        ))}
      </div>
    </>
  )
}

export function LiquidGauge({
  value: valueProp,
  defaultValue = 72,
  onValueChange,
  readOnly = false,
  label = "Storage",
  total = 128,
  unit = "GB",
  warnAt = 90,
  slosh = 1,
  color = "var(--primary)",
  rimColor = "var(--ring)",
  className,
}: LiquidGaugeProps) {
  const [internal, setInternal] = React.useState(defaultValue)
  const value = clamp(valueProp ?? internal, 0, 100)
  const [dragging, setDragging] = React.useState(false)
  // The level, its readout and the surface are written by the simulation;
  // React renders them once, from the first value, and leaves them alone.
  const [initial] = React.useState(value)
  const reduced = useReducedMotion()

  const rootRef = React.useRef<HTMLDivElement>(null)
  const liquidRef = React.useRef<HTMLDivElement>(null)
  const rimRef = React.useRef<HTMLDivElement>(null)
  const bubbleRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const percentRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const usedRefs = React.useRef<(HTMLSpanElement | null)[]>([])
  const totalRef = React.useRef(total)
  const lively = React.useRef(slosh)
  lively.current = clamp(slosh, 0, 3)

  const sim = React.useRef({
    heights: new Float64Array(COLUMNS),
    speeds: new Float64Array(COLUMNS),
    level: value,
    levelSpeed: 0,
    target: value,
    width: 0,
    height: 0,
    bubbles: Array.from({ length: BUBBLES }, (): Bubble => ({ x: 0, y: 0, r: 0, speed: 0, phase: 0, alive: false })),
    spawn: 0,
    shown: Math.round(value),
    carry: 0,
    time: 0,
    pointerX: -1,
    pointerId: -1,
    busy: true,
  })

  const setValue = (next: number) => {
    const rounded = Math.round(clamp(next, 0, 100))
    if (valueProp === undefined) setInternal(rounded)
    onValueChange?.(rounded)
  }

  const draw = React.useCallback(() => {
    const s = sim.current
    const { width, height } = s
    if (!(width && height)) return
    const levelY = height * (1 - s.level / 100)
    if (liquidRef.current) liquidRef.current.style.clipPath = surfacePolygon(s.heights, levelY, width, height, 0)
    if (rimRef.current) rimRef.current.style.clipPath = surfacePolygon(s.heights, levelY, width, height, RIM)
    s.bubbles.forEach((bubble, i) => {
      const node = bubbleRefs.current[i]
      if (!node) return
      if (!bubble.alive) {
        node.style.opacity = "0"
        return
      }
      const sway = Math.sin(s.time * 7 + bubble.phase) * 2.5
      node.style.opacity = "1"
      node.style.transform = `translate3d(${(bubble.x + sway - bubble.r).toFixed(1)}px,${(bubble.y - bubble.r).toFixed(1)}px,0) scale(${(bubble.r / 4).toFixed(3)})`
    })
    const shown = Math.round(clamp(s.level, 0, 100))
    if (shown !== s.shown) {
      s.shown = shown
      const used = ((shown / 100) * totalRef.current).toFixed(1)
      for (const node of percentRefs.current) if (node) node.textContent = String(shown)
      for (const node of usedRefs.current) if (node) node.textContent = used
    }
  }, [])

  const step = () => {
    const s = sim.current
    const { heights, speeds } = s
    const force = (s.target - s.level) * LEVEL_STIFFNESS - s.levelSpeed * LEVEL_DAMPING
    s.levelSpeed += force * STEP
    s.level += s.levelSpeed * STEP
    // Surface springs, with walls that reflect.
    let energy = Math.abs(s.target - s.level) + Math.abs(s.levelSpeed) * 0.1
    for (let i = 0; i < COLUMNS; i++) {
      const left = heights[i > 0 ? i - 1 : i]
      const right = heights[i < COLUMNS - 1 ? i + 1 : i]
      speeds[i] += ((left + right - 2 * heights[i]) * SPREAD - heights[i] * RESTORE - speeds[i] * SURFACE_DAMPING) * STEP
    }
    for (let i = 0; i < COLUMNS; i++) {
      heights[i] = clamp(heights[i] + speeds[i] * STEP, -MAX_WAVE, MAX_WAVE)
      energy = Math.max(energy, Math.abs(heights[i]), Math.abs(speeds[i]) * 0.1)
    }
    s.time += STEP
    return energy
  }

  useFrame(
    rootRef,
    (_time, delta) => {
      const s = sim.current
      if (!s.busy) return
      const elapsed = Math.min(delta, 0.05)
      s.carry += elapsed
      let energy = 0
      while (s.carry >= STEP) {
        energy = Math.max(energy, step())
        s.carry -= STEP
      }
      // Only a climbing level makes bubbles, more the faster it climbs.
      s.spawn += Math.max(0, s.levelSpeed) * BUBBLE_RATE * elapsed
      while (s.spawn >= 1) {
        s.spawn -= 1
        const free = s.bubbles.find((b) => !b.alive)
        if (!free) {
          s.spawn = 0
          break
        }
        free.alive = true
        free.x = s.width * (0.12 + Math.random() * 0.76)
        free.y = s.height - 6
        free.r = 1.5 + Math.random() * 3
        free.speed = 70 + Math.random() * 80
        free.phase = Math.random() * Math.PI * 2
      }
      const levelY = s.height * (1 - s.level / 100)
      let alive = 0
      for (const bubble of s.bubbles) {
        if (!bubble.alive) continue
        bubble.y -= bubble.speed * elapsed
        const i = clamp(Math.round((bubble.x / s.width) * (COLUMNS - 1)), 0, COLUMNS - 1)
        // At the surface it pops, and leaves a tiny dimple behind.
        if (bubble.y - bubble.r <= levelY + s.heights[i]) {
          bubble.alive = false
          s.speeds[i] += bubble.r * 6 * lively.current
        } else alive++
      }
      s.busy = s.pointerId >= 0 || alive > 0 || energy > REST_EPSILON
      if (!s.busy) {
        // Settle exactly, so the resting surface is flat.
        s.level = s.target
        s.levelSpeed = 0
        s.heights.fill(0)
        s.speeds.fill(0)
      }
      draw()
    },
    !reduced
  )

  // A new capacity rewrites the readout even when the level stays put.
  React.useEffect(() => {
    totalRef.current = total
    sim.current.shown = -1
    draw()
  }, [total, draw])

  // A new value: the spring takes it from here.
  React.useEffect(() => {
    const s = sim.current
    s.target = value
    if (reduced) {
      s.level = value
      s.levelSpeed = 0
      s.heights.fill(0)
      s.speeds.fill(0)
      for (const bubble of s.bubbles) bubble.alive = false
      draw()
      return
    }
    // The change lands with a small swell across the surface.
    const push = (value - s.level) * 3 * lively.current
    for (let i = 0; i < COLUMNS; i++) s.speeds[i] += push * Math.cos((i / (COLUMNS - 1)) * Math.PI)
    s.busy = true
  }, [value, reduced, draw])

  React.useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const resize = new ResizeObserver(([entry]) => {
      sim.current.width = entry.contentRect.width
      sim.current.height = entry.contentRect.height
      draw()
    })
    resize.observe(root)
    return () => resize.disconnect()
  }, [draw])

  const valueAt = (clientY: number) => {
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect) return value
    return (1 - (clientY - rect.top) / rect.height) * 100
  }

  // Push the columns around x by `amount`, fading out over a few columns.
  const disturb = (clientX: number, amount: number, reach = 3) => {
    const s = sim.current
    const rect = rootRef.current?.getBoundingClientRect()
    if (!rect || reduced) return
    const center = ((clientX - rect.left) / rect.width) * (COLUMNS - 1)
    for (let i = 0; i < COLUMNS; i++) {
      const falloff = 1 - Math.abs(i - center) / reach
      if (falloff > 0) s.speeds[i] += amount * falloff * lively.current
    }
    s.busy = true
  }

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (readOnly || (event.pointerType === "mouse" && event.button !== 0)) return
    const s = sim.current
    event.currentTarget.setPointerCapture?.(event.pointerId)
    s.pointerId = event.pointerId
    s.pointerX = event.clientX
    setDragging(true)
    // The press itself lands like a drop.
    disturb(event.clientX, 260, 2.5)
    setValue(valueAt(event.clientY))
    s.busy = true
  }

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const s = sim.current
    const dx = s.pointerX < 0 ? 0 : event.clientX - s.pointerX
    s.pointerX = event.clientX
    if (s.pointerId === event.pointerId) {
      // A sideways drag rocks the whole body: one side rises, the other falls.
      if (!reduced) for (let i = 0; i < COLUMNS; i++) s.speeds[i] += ((i / (COLUMNS - 1)) * 2 - 1) * dx * SLOSH * lively.current
      setValue(valueAt(event.clientY))
      s.busy = true
      return
    }
    // Moving through the liquid stirs it, behind the pointer.
    const rect = rootRef.current?.getBoundingClientRect()
    if (reduced || event.pointerType === "touch" || !rect || dx === 0) return
    const levelY = rect.height * (1 - s.level / 100)
    if (event.clientY - rect.top > levelY + 8) disturb(event.clientX, Math.min(Math.abs(dx), 40) * STIR, 2)
  }

  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const s = sim.current
    if (s.pointerId !== event.pointerId) return
    s.pointerId = -1
    setDragging(false)
  }

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (readOnly) return
    const steps: Record<string, number> = { ArrowUp: 1, ArrowRight: 1, ArrowDown: -1, ArrowLeft: -1, PageUp: 10, PageDown: -10 }
    let next: number | undefined
    if (event.key in steps) next = value + steps[event.key] * (event.shiftKey ? 10 : 1)
    else if (event.key === "Home") next = 0
    else if (event.key === "End") next = 100
    if (next === undefined) return
    event.preventDefault()
    setValue(next)
  }

  const warn = value >= warnAt
  const status = warn ? "Almost full" : `${100 - Math.round(value)}% free`
  const used = ((Math.round(value) / 100) * total).toFixed(1)
  const textProps = { label, status, value: initial, used: ((Math.round(initial) / 100) * total).toFixed(1), total, unit }

  return (
    <div
      ref={rootRef}
      role={readOnly ? "meter" : "slider"}
      tabIndex={readOnly ? undefined : 0}
      aria-label={label}
      aria-orientation={readOnly ? undefined : "vertical"}
      aria-valuemax={100}
      aria-valuemin={0}
      aria-valuenow={Math.round(value)}
      aria-valuetext={`${Math.round(value)}%, ${used} of ${total} ${unit} used`}
      className={cn(
        "relative h-[22.5em] w-[18em] max-w-full touch-none overflow-hidden rounded-card border border-border bg-card text-foreground select-none",
        "transition-shadow duration-500 motion-reduce:transition-none",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        !readOnly && (dragging ? "cursor-grabbing" : "cursor-ns-resize"),
        className
      )}
      style={{
        boxShadow: `0 1.5em 4em -1.5em color-mix(in oklab, ${warn ? rimColor : color} ${warn ? 60 : 55}%, transparent), inset 0 1px 0 color-mix(in oklab, var(--foreground) 10%, transparent)`,
      }}
      onKeyDown={onKeyDown}
      onLostPointerCapture={onPointerUp}
      onPointerCancel={onPointerUp}
      onPointerDown={onPointerDown}
      onPointerLeave={() => {
        if (sim.current.pointerId < 0) sim.current.pointerX = -1
      }}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
    >
      <GaugeText
        {...textProps}
        percentRef={(node) => {
          percentRefs.current[0] = node
        }}
        usedRef={(node) => {
          usedRefs.current[0] = node
        }}
      />

      {/* The meniscus, a bright band just above the liquid. */}
      <div
        ref={rimRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ clipPath: flatPolygon(initial, RIM), background: rimColor }}
      />

      {/* The liquid, with a second copy of the text in its own colour. */}
      <div
        ref={liquidRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 text-primary-foreground"
        style={{
          clipPath: flatPolygon(initial),
          background: `linear-gradient(180deg, ${color}, color-mix(in oklab, ${color} 78%, var(--background)))`,
        }}
      >
        <GaugeText
          {...textProps}
          percentRef={(node) => {
            percentRefs.current[1] = node
          }}
          usedRef={(node) => {
            usedRefs.current[1] = node
          }}
        />
        {Array.from({ length: BUBBLES }, (_, i) => (
          <span
            key={i}
            ref={(node) => {
              bubbleRefs.current[i] = node
            }}
            className="absolute top-0 left-0 size-2 rounded-full border opacity-0"
            style={{ borderColor: rimColor, background: `color-mix(in oklab, ${rimColor} 25%, transparent)` }}
          />
        ))}
      </div>
    </div>
  )
}
