"use client"

// designlang effects: Warp tunnel.
// Adapted from Magic UI (warp-background.tsx), https://github.com/magicuidesign/magicui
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
// Changes: beam colours from two theme variables instead of random hues; repeatable lanes and timing; CSS keyframes
// in place of the motion library; beams already in flight on mount; fog at the far end; still for reduced motion.
// Four grid walls drawn in perspective make a tunnel around the content, and
// blocks of light fly along the walls toward the viewer.

import * as React from "react"

import { cn } from "@/lib/utils"

import { seeded, useInView, useReducedMotion } from "./lib/fx"

export type WarpTunnelProps = {
  /** Strength of the perspective, in pixels. Smaller is deeper. */
  perspective?: number
  /** Beams of light on each of the four walls. */
  beamsPerSide?: number
  /** Width of one grid cell and of a beam, as a percentage of the wall. */
  beamSize?: number
  /** Seconds a beam takes to fly the length of the tunnel. */
  duration?: number
  /** Colour of the grid lines. Any CSS colour. */
  gridColor?: string
  /** Colour of the beams. */
  beamColor?: string
  /** Colour of every other beam. */
  secondColor?: string
  /** Hide the far end of the tunnel in a haze, with a light at its centre. */
  fog?: boolean
  className?: string
  children?: React.ReactNode
}

const WALLS: { key: string; style: React.CSSProperties }[] = [
  { key: "top", style: { top: 0, left: 0, width: "100cqi", transformOrigin: "50% 0%", transform: "rotateX(-90deg)" } },
  { key: "bottom", style: { top: "100%", left: 0, width: "100cqi", transformOrigin: "50% 0%", transform: "rotateX(-90deg)" } },
  { key: "left", style: { top: 0, left: 0, width: "100cqh", transformOrigin: "0% 0%", transform: "rotate(90deg) rotateX(-90deg)" } },
  { key: "right", style: { top: 0, right: 0, width: "100cqh", transformOrigin: "100% 0%", transform: "rotate(-90deg) rotateX(-90deg)" } },
]

const KEYFRAMES = `@media (prefers-reduced-motion: no-preference) {
  @keyframes fx-warp-tunnel-fly {
    from { transform: translate(-50%, 100cqh); }
    to { transform: translate(-50%, -100%); }
  }
}`

export function WarpTunnel({
  perspective = 100,
  beamsPerSide = 3,
  beamSize = 5,
  duration = 3,
  gridColor = "var(--input)",
  beamColor = "var(--primary)",
  secondColor = "var(--ring)",
  fog = true,
  className,
  children,
}: WarpTunnelProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const inView = useInView(root)
  const reduced = useReducedMotion()

  // Lanes, lengths and timing are fixed by a seed, so the server and the
  // browser draw the same tunnel.
  const walls = React.useMemo(() => {
    const random = seeded(4099)
    const cells = Math.max(1, Math.floor(100 / beamSize))
    const count = Math.max(0, Math.round(beamsPerSide))
    const step = cells / Math.max(1, count)
    return WALLS.map((wall, side) => ({
      ...wall,
      beams: Array.from({ length: count }, (_, i) => ({
        lane: Math.min(cells - 1, Math.max(1, Math.floor((i + random()) * step))),
        length: 2 + Math.floor(random() * 8),
        offset: random(),
        pace: 0.8 + random() * 0.6,
        second: (i + side) % 2 === 1,
      })),
    }))
  }, [beamsPerSide, beamSize])

  const cell = `${beamSize}%`
  // Rungs across the wall are twice as close as the lanes along it, and the
  // first one sits half a step in, so no line is smeared across the near edge.
  const rung = `${beamSize / 2}%`
  const grid = `linear-gradient(${gridColor} 0 1px, transparent 1px) 50% ${beamSize / 4}cqh / ${cell} ${rung}, linear-gradient(90deg, ${gridColor} 0 1px, transparent 1px) 50% 50% / ${cell} ${cell}`

  return (
    <div ref={root} className={cn("relative isolate overflow-hidden bg-background", className)}>
      <style>{KEYFRAMES}</style>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 overflow-hidden"
        style={{ containerType: "size", perspective: `${perspective}px` }}
      >
        {walls.map((wall) => (
          <div key={wall.key} className="absolute h-[100cqmax]" style={{ ...wall.style, containerType: "size", background: grid }}>
            {wall.beams.map((beam, i) => {
              const color = beam.second ? secondColor : beamColor
              const seconds = Math.max(0.2, duration) * beam.pace
              return (
                <div
                  key={i}
                  className="absolute top-0"
                  style={{
                    left: `${beam.lane * beamSize}%`,
                    width: cell,
                    aspectRatio: `1 / ${beam.length}`,
                    background: `linear-gradient(${color}, color-mix(in oklab, ${color} 55%, transparent) 14%, transparent)`,
                    boxShadow: `0 0 ${beamSize / 3}cqw color-mix(in oklab, ${color} 40%, transparent)`,
                    // The resting place, which is all reduced motion shows.
                    transform: `translate(-50%, ${Math.round(beam.offset * 70 + 5)}cqh)`,
                    animation: reduced ? undefined : `fx-warp-tunnel-fly ${seconds.toFixed(2)}s linear ${(-beam.offset * seconds).toFixed(2)}s infinite`,
                    animationPlayState: inView ? "running" : "paused",
                  }}
                />
              )
            })}
          </div>
        ))}
        {fog ? (
          <div
            className="absolute inset-0"
            style={{
              background: `radial-gradient(closest-side, color-mix(in oklab, ${beamColor} 70%, var(--background)) 0%, color-mix(in oklab, ${beamColor} 30%, var(--background)) 7%, var(--background) 17%, color-mix(in oklab, var(--background) 70%, transparent) 26%, transparent 46%)`,
            }}
          />
        ) : null}
      </div>
      {children}
    </div>
  )
}
