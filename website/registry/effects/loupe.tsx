"use client"

// designlang effects: Loupe.
// Adapted from Magic UI (lens.tsx), https://github.com/magicuidesign/magicui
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
// Changes: no motion library; follows through CSS variables without re-rendering; drifts by itself when idle; a glass rim
// with theme colours; arrow keys move it; the copy is inert and hidden from screen readers; still for reduced motion.
// A round magnifying glass over whatever is inside. It follows the pointer,
// showing an enlarged copy of the content under it, and wanders slowly when
// nobody is pointing.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

export type LoupeProps = {
  /** What is magnified. It is rendered twice, so give it no ids. */
  children?: React.ReactNode
  /** How much the glass enlarges: 1.6 is 160 percent. */
  zoom?: number
  /** Diameter of the glass, in pixels. */
  size?: number
  /** Wander slowly when no pointer is over it. Off, the glass shows only on hover and focus. */
  idle?: boolean
  /** How much the glass lags behind the pointer, 0 to 1. */
  smoothing?: number
  /** Colour of the rim. Any CSS colour. */
  rimColor?: string
  /** Colour of the glow under the glass. */
  glowColor?: string
  /** What screen readers call the region. */
  label?: string
  className?: string
}

type Spot = { x: number; y: number }

const REST: Spot = { x: 0.6, y: 0.42 }

export function Loupe({
  children,
  zoom = 1.6,
  size = 170,
  idle = true,
  smoothing = 0.5,
  rimColor = "var(--ring)",
  glowColor = "var(--primary)",
  label = "Magnified view. Arrow keys move the glass.",
  className,
}: LoupeProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const spot = React.useRef<Spot>({ ...REST })
  const aim = React.useRef<Spot>({ ...REST })
  const pointer = React.useRef(false)
  const [over, setOver] = React.useState(false)
  const [keys, setKeys] = React.useState(false)
  const [dismissed, setDismissed] = React.useState(false)
  const reduced = useReducedMotion()
  const shown = !dismissed && (reduced || idle || over || keys)

  const write = () => {
    const el = root.current
    if (!el) return
    el.style.setProperty("--fx-loupe-x", `${(spot.current.x * 100).toFixed(2)}%`)
    el.style.setProperty("--fx-loupe-y", `${(spot.current.y * 100).toFixed(2)}%`)
  }

  useFrame(
    root,
    (time, delta) => {
      if (!pointer.current && !keys && idle) {
        aim.current.x = 0.5 + 0.3 * Math.sin(time * 0.55)
        aim.current.y = 0.5 + 0.26 * Math.sin(time * 0.83 + 1.1)
      }
      const ease = 1 - Math.exp(-delta * lerp(40, 3.5, clamp(smoothing)))
      const dx = aim.current.x - spot.current.x
      const dy = aim.current.y - spot.current.y
      if (Math.abs(dx) + Math.abs(dy) < 0.0002) return
      spot.current.x += dx * ease
      spot.current.y += dy * ease
      write()
    },
    !reduced
  )

  const follow = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduced) return
    const box = event.currentTarget.getBoundingClientRect()
    aim.current = {
      x: clamp((event.clientX - box.left) / box.width),
      y: clamp((event.clientY - box.top) / box.height),
    }
    pointer.current = true
    if (!over) setOver(true)
    if (dismissed) setDismissed(false)
  }
  const leave = () => {
    pointer.current = false
    setOver(false)
  }
  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return
    if (event.key === "Escape") {
      setDismissed(true)
      return
    }
    const step = { ArrowLeft: [-0.05, 0], ArrowRight: [0.05, 0], ArrowUp: [0, -0.05], ArrowDown: [0, 0.05] }[event.key]
    if (!step) return
    event.preventDefault()
    const from = keys ? aim.current : spot.current
    aim.current = { x: clamp(from.x + step[0]), y: clamp(from.y + step[1]) }
    setKeys(true)
    setDismissed(false)
    // With reduced motion there is no frame loop, so the step is taken at once.
    if (reduced) {
      spot.current = { ...aim.current }
      write()
    }
  }

  const at = "var(--fx-loupe-x) var(--fx-loupe-y)"
  return (
    <div
      ref={root}
      role="group"
      aria-label={label}
      tabIndex={0}
      className={cn("relative isolate overflow-hidden bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring", className)}
      style={{ "--fx-loupe-x": `${REST.x * 100}%`, "--fx-loupe-y": `${REST.y * 100}%` } as React.CSSProperties}
      onPointerMove={follow}
      onPointerLeave={leave}
      onKeyDown={onKeyDown}
      onBlur={() => setKeys(false)}
    >
      {children}
      {/* The enlarged copy, cut to a circle. Nothing in it can be reached or read twice. */}
      <div
        aria-hidden="true"
        inert
        className={cn("pointer-events-none absolute inset-0 z-10 [background:inherit] motion-safe:transition-opacity motion-safe:duration-200 motion-reduce:transition-none", shown ? "opacity-100" : "opacity-0")}
        style={{ clipPath: `circle(${size / 2}px at ${at})` }}
      >
        <div className="absolute inset-0 [background:inherit]" style={{ transform: `scale(${zoom})`, transformOrigin: at }}>
          {children}
        </div>
      </div>
      {/* The glass itself: rim, shine and the glow it throws. */}
      <div
        aria-hidden="true"
        className={cn("pointer-events-none absolute z-20 rounded-full motion-safe:transition-[opacity,scale] motion-safe:duration-200 motion-safe:ease-out motion-reduce:transition-none", shown ? "scale-100 opacity-100" : "scale-75 opacity-0")}
        style={{
          left: "var(--fx-loupe-x)",
          top: "var(--fx-loupe-y)",
          width: size,
          height: size,
          translate: "-50% -50%",
          border: `1.5px solid color-mix(in oklab, ${rimColor} 85%, transparent)`,
          background: `radial-gradient(circle at 30% 22%, color-mix(in oklab, ${rimColor} 16%, transparent), transparent 46%)`,
          boxShadow: `0 0 0 4px color-mix(in oklab, ${rimColor} 14%, transparent), 0 22px 60px -14px color-mix(in oklab, ${glowColor} 85%, transparent), 0 0 34px -6px color-mix(in oklab, ${rimColor} 55%, transparent), inset 0 -16px 34px -16px color-mix(in oklab, ${glowColor} 70%, transparent), inset 0 0 0 1px color-mix(in oklab, var(--foreground) 14%, transparent)`,
        }}
      />
    </div>
  )
}
