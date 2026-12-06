"use client"

// designlang effects: Icon globe.
// Adapted from Magic UI (icon-cloud.tsx), https://github.com/magicuidesign/magicui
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
// Changes: icons are live elements, not canvas bitmaps, so no server renderer or image loading; a wire globe added;
// drag with momentum via pointer events; own pause button; theme colours; still for reduced motion; pauses off screen.
// Icons spread evenly over a sphere that turns slowly. Near icons are large
// and bright, far ones small and dim. Drag to spin it; the pointer steers it.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

export type IconGlobeProps = {
  /** The icons: any elements. Around twenty fill the sphere well. */
  icons?: React.ReactNode[]
  /** Width and height of the globe, in pixels. It shrinks to fit a narrow parent. */
  size?: number
  /** Width and height of an icon at the front, in pixels. */
  iconSize?: number
  /** How fast it turns by itself. 0 holds it still until it is dragged. */
  speed?: number
  /** How much icons at the back shrink and dim, 0 to 1. */
  depth?: number
  /** Draw the lines of the globe behind the icons. */
  wire?: boolean
  /** Let people spin it by dragging. */
  draggable?: boolean
  /** Show the pause button. Leave it on unless the page has its own way to stop motion. */
  showControl?: boolean
  /** Colour of the glow inside the globe. Any CSS colour. */
  color?: string
  /** Colour of the light on its far edge. */
  secondColor?: string
  /** What screen readers call the figure. */
  label?: string
  className?: string
}

type Turn = { x: number; y: number }

const START: Turn = { x: -0.32, y: 0.5 }
const fix = (value: number) => Math.round(value * 100) / 100

// A point on the unit sphere after turning about the upright axis, then tilting.
function place(px: number, py: number, pz: number, turn: Turn): [number, number, number] {
  const cosY = Math.cos(turn.y)
  const sinY = Math.sin(turn.y)
  const cosX = Math.cos(turn.x)
  const sinX = Math.sin(turn.x)
  const x = px * cosY - pz * sinY
  const z1 = px * sinY + pz * cosY
  return [x, py * cosX - z1 * sinX, py * sinX + z1 * cosX]
}

// The globe's lines: five parallels and six meridians, as paths on a 100 by 100 drawing.
function wirePaths(turn: Turn): string[] {
  const paths: string[] = []
  const line = (point: (t: number) => [number, number, number]) => {
    let d = ""
    for (let i = 0; i <= 36; i++) {
      const [x, y, z] = point((i / 36) * Math.PI * 2)
      const [sx, sy] = place(x, y, z, turn)
      d += `${i ? "L" : "M"}${fix(50 + sx * 46)} ${fix(50 + sy * 46)}`
    }
    paths.push(d)
  }
  for (let i = -2; i <= 2; i++) {
    const lat = (i * Math.PI) / 6
    line((t) => [Math.cos(lat) * Math.cos(t), Math.sin(lat), Math.cos(lat) * Math.sin(t)])
  }
  for (let i = 0; i < 6; i++) {
    const lon = (i * Math.PI) / 6
    line((t) => [Math.cos(t) * Math.cos(lon), Math.sin(t), Math.cos(t) * Math.sin(lon)])
  }
  return paths
}

export function IconGlobe({
  icons = [],
  size = 380,
  iconSize = 44,
  speed = 1,
  depth = 0.7,
  wire = true,
  draggable = true,
  showControl = true,
  color = "var(--primary)",
  secondColor = "var(--ring)",
  label = "A turning globe of icons",
  className,
}: IconGlobeProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const nodes = React.useRef<(HTMLDivElement | null)[]>([])
  const lines = React.useRef<(SVGPathElement | null)[]>([])
  const turn = React.useRef<Turn>({ ...START })
  const pace = React.useRef<Turn>({ x: 0, y: 0.35 * speed })
  const pointer = React.useRef({ x: 0, y: 0, inside: false })
  const drag = React.useRef<{ x: number; y: number; id: number } | null>(null)
  const [paused, setPaused] = React.useState(false)
  const [holding, setHolding] = React.useState(false)
  const reduced = useReducedMotion()

  // Evenly spread points: a spiral from pole to pole.
  const points = React.useMemo(() => {
    const count = icons.length
    const step = Math.PI * (3 - Math.sqrt(5))
    return Array.from({ length: count }, (_, i) => {
      const y = count > 1 ? 1 - (i / (count - 1)) * 2 * 0.94 - 0.06 : 0
      const r = Math.sqrt(1 - y * y)
      return [Math.cos(i * step) * r, y, Math.sin(i * step) * r] as [number, number, number]
    })
  }, [icons.length])

  // How far from the centre an icon travels, as a share of the globe's width.
  const reach = 46 * (1 - Math.min(0.6, iconSize / Math.max(1, size)) * 0.5)
  const pose = (point: [number, number, number]) => {
    const [x, y, z] = place(point[0], point[1], point[2], turn.current)
    const scale = lerp(1, (z + 2) / 3, depth)
    return {
      left: `${fix(50 + x * reach)}%`,
      top: `${fix(50 + y * reach)}%`,
      transform: `translate(-50%, -50%) scale(${fix(scale)})`,
      opacity: String(fix(lerp(1, clamp((z + 1.4) / 2, 0.16, 1), depth))),
      zIndex: String(Math.round(z * 100) + 100),
    }
  }

  useFrame(
    root,
    (_, delta) => {
      const held = drag.current !== null
      if (!held) {
        let wantY = paused ? 0 : 0.35 * speed
        let wantX = 0
        if (!paused && pointer.current.inside) {
          wantY += pointer.current.x * 1.1 * speed
          wantX += -pointer.current.y * 0.8 * speed
        }
        const ease = 1 - Math.exp(-delta * 2.6)
        pace.current.x += (wantX - pace.current.x) * ease
        pace.current.y += (wantY - pace.current.y) * ease
        if (Math.abs(pace.current.x) + Math.abs(pace.current.y) < 0.0005) return
        turn.current.x += pace.current.x * delta
        turn.current.y += pace.current.y * delta
      }
      points.forEach((point, i) => {
        const node = nodes.current[i]
        if (!node) return
        const next = pose(point)
        node.style.left = next.left
        node.style.top = next.top
        node.style.transform = next.transform
        node.style.opacity = next.opacity
        node.style.zIndex = next.zIndex
      })
      if (wire) wirePaths(turn.current).forEach((d, i) => lines.current[i]?.setAttribute("d", d))
    },
    !reduced
  )

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (reduced) return
    const box = event.currentTarget.getBoundingClientRect()
    pointer.current = {
      x: clamp((event.clientX - box.left) / box.width, 0, 1) - 0.5,
      y: clamp((event.clientY - box.top) / box.height, 0, 1) - 0.5,
      inside: true,
    }
    const held = drag.current
    if (!held || held.id !== event.pointerId) return
    const dx = event.clientX - held.x
    const dy = event.clientY - held.y
    held.x = event.clientX
    held.y = event.clientY
    turn.current.y += dx * 0.007
    turn.current.x -= dy * 0.007
    // What it keeps turning at when it is let go.
    pace.current = { x: clamp(-dy * 0.4, -6, 6), y: clamp(dx * 0.4, -6, 6) }
  }
  const release = () => {
    drag.current = null
    setHolding(false)
  }

  return (
    <div
      ref={root}
      className={cn("relative isolate aspect-square select-none", className)}
      style={{ width: `min(100%, ${size}px)` }}
    >
      <div
        role="img"
        aria-label={label}
        className={cn("absolute inset-0", draggable && !reduced && (holding ? "cursor-grabbing" : "cursor-grab"))}
        style={{ touchAction: draggable ? "pan-y" : undefined }}
        onPointerMove={onPointerMove}
        onPointerLeave={() => {
          pointer.current.inside = false
        }}
        onPointerDown={(event) => {
          if (!draggable || reduced) return
          drag.current = { x: event.clientX, y: event.clientY, id: event.pointerId }
          setHolding(true)
          try {
            event.currentTarget.setPointerCapture(event.pointerId)
          } catch {
            // A pointer the browser does not know (a forwarded one) cannot be captured; dragging still works inside the globe.
          }
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <div
          aria-hidden="true"
          className="absolute inset-[4%] rounded-full"
          style={{
            background: `radial-gradient(circle at 34% 28%, color-mix(in oklab, ${color} 34%, transparent), color-mix(in oklab, ${color} 9%, transparent) 58%, transparent 74%)`,
            boxShadow: `inset -18px -26px 60px -22px color-mix(in oklab, ${secondColor} 45%, transparent), inset 0 0 0 1px color-mix(in oklab, var(--input) 70%, transparent), 0 0 90px -24px color-mix(in oklab, ${color} 75%, transparent)`,
          }}
        />
        {wire ? (
          <svg aria-hidden="true" viewBox="0 0 100 100" className="absolute inset-0 size-full" fill="none" stroke="var(--input)" strokeOpacity="0.55">
            {wirePaths(turn.current).map((d, i) => (
              <path
                key={i}
                ref={(el) => {
                  lines.current[i] = el
                }}
                d={d}
                strokeWidth="1"
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
        ) : null}
        <div aria-hidden="true" className="absolute inset-0">
          {icons.map((icon, i) => (
            <div
              key={i}
              ref={(el) => {
                nodes.current[i] = el
              }}
              className="absolute grid place-items-center"
              style={{ width: iconSize, height: iconSize, ...pose(points[i]) }}
            >
              {icon}
            </div>
          ))}
        </div>
      </div>
      {showControl && !reduced ? (
        <button
          type="button"
          aria-pressed={paused}
          aria-label="Pause the globe"
          onClick={() => setPaused((value) => !value)}
          className="absolute top-0 right-0 z-10 grid size-10 place-items-center rounded-full border border-border bg-card text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4" fill="currentColor">
            {paused ? <path d="M5 3.2v9.6a.6.6 0 0 0 .9.5l7.6-4.8a.6.6 0 0 0 0-1L5.9 2.7a.6.6 0 0 0-.9.5Z" /> : <path d="M4 3h3v10H4V3Zm5 0h3v10H9V3Z" />}
          </svg>
        </button>
      ) : null}
    </div>
  )
}
