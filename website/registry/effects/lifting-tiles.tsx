"use client"

// designlang effects: Lifting tiles.
// Adapted from Eldora UI (animated-frameworks.tsx), https://github.com/karthikmudunuri/eldoraui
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
// Changes: colours from theme variables, brand logos replaced by drawn icons
// passed as items, the travelling light is a dashed stroke (no mask or offset
// path), lit state on the lifted tile, timers stop off screen, reduced motion.

import * as React from "react"

import { cn } from "@/lib/utils"

import { useInView, useReducedMotion } from "./lib/fx"

export type LiftingTile = { label: string; icon: React.ReactNode }

export type LiftingTilesProps = {
  /** The tiles: a name and a drawing for each. Two to five read best. */
  items?: LiftingTile[]
  /** Width of a tile, in pixels. */
  size?: number
  /** Seconds a tile stays lifted. */
  hold?: number
  /** Seconds between one tile coming down and the next going up. */
  rest?: number
  /** How far a tile rises, in pixels. */
  lift?: number
  /** How far a lifted tile tips back, in degrees. */
  tilt?: number
  /** Seconds the light takes to run its route. */
  run?: number
  /** Show each tile's name under it. */
  labels?: boolean
  /** Colour of the glow under the lifted tile. Any CSS colour. */
  color?: string
  /** Colour of the travelling light and the lamp on the lifted tile. */
  signalColor?: string
  className?: string
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round", strokeLinejoin: "round" } as const

const DEFAULT_ITEMS: LiftingTile[] = [
  {
    label: "Booking",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <rect x="3.5" y="5" width="17" height="15" rx="2.5" />
        <path d="M3.5 10h17M8 3v4M16 3v4M8.5 15l2.2 2.2 4.6-4.6" />
      </svg>
    ),
  },
  {
    label: "Reminder",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0M12 3v2" />
      </svg>
    ),
  },
  {
    label: "Waiting list",
    icon: (
      <svg viewBox="0 0 24 24" {...stroke}>
        <circle cx="5" cy="6.5" r="1.3" />
        <circle cx="5" cy="12" r="1.3" />
        <circle cx="5" cy="17.5" r="1.3" />
        <path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h6" />
      </svg>
    ),
  },
]

const ROUTE = "M 1 0 v 5 q 0 5 5 5 h 39 q 5 0 5 5 v 70 q 0 5 5 5 h 39 q 5 0 5 5 v 5"
const MIRROR = "M 99 0 v 5 q 0 5 -5 5 h -39 q -5 0 -5 5 v 70 q 0 5 -5 5 h -39 q -5 0 -5 5 v 5"

const KEYFRAMES = `@media (prefers-reduced-motion: no-preference) {
@keyframes fx-lifting-tiles-run { from { stroke-dashoffset: 18; } 82%, to { stroke-dashoffset: -100; } }
.fx-lifting-tiles-run { animation: fx-lifting-tiles-run var(--fx-run) cubic-bezier(0.7, 0.2, 0.3, 0.8) infinite; }
}`

export function LiftingTiles({
  items = DEFAULT_ITEMS,
  size = 108,
  hold = 1.2,
  rest = 0.7,
  lift = 10,
  tilt = 12,
  run = 3.5,
  labels = true,
  color = "var(--primary)",
  signalColor = "var(--ring)",
  className,
}: LiftingTilesProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(root)
  const middle = Math.floor((items.length - 1) / 2)
  // Which tile is up; -1 while all are down. The middle one starts up, so the
  // server picture and the reduced-motion picture show the lit state.
  const [up, setUp] = React.useState(middle)

  React.useEffect(() => {
    if (reduced || !inView || items.length === 0) {
      setUp(middle)
      return
    }
    let timer = 0
    let next = middle
    const raise = () => {
      setUp(next)
      timer = window.setTimeout(lower, Math.max(hold, 0.1) * 1000)
    }
    const lower = () => {
      setUp(-1)
      next = (next + 1) % items.length
      timer = window.setTimeout(raise, Math.max(rest, 0.05) * 1000)
    }
    timer = window.setTimeout(lower, Math.max(hold, 0.1) * 1000)
    return () => window.clearTimeout(timer)
  }, [reduced, inView, items.length, middle, hold, rest])

  return (
    <div
      ref={root}
      className={cn("relative isolate grid place-items-center py-10", className)}
      style={{ "--fx-run": `${Math.max(run, 0.4)}s` } as React.CSSProperties}
    >
      <style>{KEYFRAMES}</style>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        fill="none"
        className="pointer-events-none absolute top-0 left-1/2 -z-10 aspect-square h-full max-w-full -translate-x-1/2"
      >
        {[ROUTE, MIRROR].map((d, i) => (
          <g key={i}>
            <path d={d} stroke="var(--input)" strokeWidth="0.35" />
            <path
              d={d}
              pathLength={100}
              stroke={i ? color : signalColor}
              strokeWidth="0.9"
              strokeLinecap="round"
              strokeDasharray="18 200"
              strokeDashoffset={-46}
              className="fx-lifting-tiles-run"
              style={{
                animationDelay: `${i ? run / -2 : 0}s`,
                filter: `drop-shadow(0 0 2px ${i ? color : signalColor})`,
              }}
            />
          </g>
        ))}
      </svg>
      <ul className="flex w-full items-start justify-center gap-[clamp(0.5rem,3vw,1.25rem)] [perspective:900px]">
        {items.map((item, i) => {
          const lit = i === up
          return (
            <li key={i} className="grid min-w-0 flex-1 justify-items-center gap-3" style={{ maxWidth: size }}>
              <div
                className="relative grid aspect-square w-full place-items-center rounded-card border bg-card transition-[transform,box-shadow,border-color,color] duration-700 ease-out will-change-transform motion-reduce:transition-none"
                style={{
                  transform: lit ? `translateY(${-lift}px) rotateX(${tilt}deg) translateZ(20px)` : "none",
                  color: lit ? "var(--foreground)" : "var(--muted-foreground)",
                  borderColor: lit ? `color-mix(in oklab, ${color} 70%, var(--border))` : "var(--border)",
                  backgroundImage: `linear-gradient(to bottom, color-mix(in oklab, var(--foreground) 7%, transparent), transparent 70%)`,
                  boxShadow: lit
                    ? `0 ${lift * 2.4}px ${lift * 5}px -${lift * 0.6}px color-mix(in oklab, ${color} 85%, transparent), 0 0 0 1px color-mix(in oklab, ${color} 40%, transparent), inset 0 1px 0 color-mix(in oklab, var(--foreground) 16%, transparent), inset 0 -${lift * 2}px ${lift * 3}px -${lift * 2}px color-mix(in oklab, ${color} 55%, transparent)`
                    : `0 6px 18px -10px color-mix(in oklab, var(--foreground) 30%, transparent), inset 0 1px 0 color-mix(in oklab, var(--foreground) 8%, transparent)`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[inherit] transition-opacity duration-700 ease-out motion-reduce:transition-none"
                  style={{
                    opacity: lit ? 1 : 0,
                    backgroundImage: `radial-gradient(120% 90% at 50% 115%, color-mix(in oklab, ${color} 75%, transparent), transparent 70%), linear-gradient(to bottom, color-mix(in oklab, ${color} 22%, transparent), transparent)`,
                  }}
                />
                <span
                  aria-hidden="true"
                  className="absolute top-[11%] right-[11%] size-[7%] min-h-1.5 min-w-1.5 rounded-full transition-[background-color,box-shadow] duration-700 motion-reduce:transition-none"
                  style={{
                    backgroundColor: lit ? signalColor : "var(--input)",
                    boxShadow: lit ? `0 0 10px 1px ${signalColor}` : "none",
                  }}
                />
                <span
                  aria-hidden="true"
                  className="relative block size-[38%] transition-[filter] duration-700 motion-reduce:transition-none [&>svg]:size-full"
                  style={{ filter: lit ? `drop-shadow(0 0 0.5rem color-mix(in oklab, ${signalColor} 80%, transparent))` : "none" }}
                >
                  {item.icon}
                </span>
              </div>
              <span className={labels ? "text-center text-sm text-muted-foreground" : "sr-only"}>{item.label}</span>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
