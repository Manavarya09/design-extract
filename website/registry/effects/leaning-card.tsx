"use client"

// designlang effects: Leaning card.
// Written for the library; no third-party code.
// A card that leans in 3D under the pointer, as if pressed where the pointer
// is, on a spring that brings it back level afterwards. Children marked
// data-depth="0.2" to "1" lift off the surface by that share of the depth, a
// band of sheen crosses the surface away from the pointer, and the shadow
// shifts with the lean. Until it is first touched it sways very slowly.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type LeaningCardProps = {
  /** The most it leans, in degrees. */
  tilt?: number
  /** Distance of the viewer, in pixels. Smaller is more dramatic. */
  perspective?: number
  /** Size under the pointer: 1 is no change, 1.05 is five per cent larger. */
  lift?: number
  /** Strength of the band of sheen, from 0 to 1. */
  sheen?: number
  /** How far a child with data-depth="1" lifts off the surface, in pixels. */
  depth?: number
  /** Lean the other way: the side under the pointer rises instead of dipping. */
  reverse?: boolean
  /** Sway slowly until the pointer first touches it. */
  sway?: boolean
  /** Colour of the sheen; its bright middle is the theme's second accent. */
  sheenColor?: string
  /** Classes for the card itself: its fill, border, corners and padding. */
  className?: string
  children?: React.ReactNode
}

const STIFFNESS = 150
const DAMPING = 13
const shadowOf = (x: number, y: number, hover: number) =>
  `${x.toFixed(1)}px ${(16 + y + 12 * hover).toFixed(1)}px ${(36 + 18 * hover).toFixed(1)}px -16px color-mix(in oklab, var(--foreground) ${Math.round(20 + 8 * hover)}%, transparent), ${(x * 2).toFixed(1)}px ${(24 + y * 2).toFixed(1)}px ${(70 + 20 * hover).toFixed(1)}px -24px color-mix(in oklab, var(--primary) ${Math.round(55 + 25 * hover)}%, transparent)`

export function LeaningCard({
  tilt = 10,
  perspective = 900,
  lift = 1.03,
  sheen = 0.5,
  depth = 24,
  reverse = false,
  sway = true,
  sheenColor = "var(--primary)",
  className,
  children,
}: LeaningCardProps) {
  const outer = React.useRef<HTMLDivElement>(null)
  const surface = React.useRef<HTMLDivElement>(null)
  const band = React.useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const [touched, setTouched] = React.useState(false)
  const [awake, setAwake] = React.useState(false)
  const swaying = sway && !touched && !reduced
  // nx, ny: where the lean is heading, from -1 to 1. h: 1 while pointed at.
  const state = React.useRef({ x: 0, y: 0, h: 0, vx: 0, vy: 0, vh: 0, nx: 0, ny: 0, nh: 0 })

  const write = React.useCallback(() => {
    const card = surface.current
    if (!card) return
    const s = state.current
    const way = reverse ? -1 : 1
    const rx = -s.y * tilt * way
    const ry = s.x * tilt * way
    const raised = clamp(Math.max(s.h, Math.hypot(s.x, s.y)))
    card.style.transform = `rotateX(${rx.toFixed(2)}deg) rotateY(${ry.toFixed(2)}deg) scale(${(1 + (lift - 1) * s.h).toFixed(4)})`
    card.style.boxShadow = shadowOf(-ry * 1.4, rx * 1.4, s.h)
    if (band.current) {
      // The band sits at the far side from the pointer.
      band.current.style.backgroundPosition = `${(50 + s.x * 21).toFixed(1)}% 0`
      band.current.style.opacity = (clamp(sheen) * (0.35 + 0.65 * raised)).toFixed(3)
    }
    for (const layer of card.querySelectorAll<HTMLElement>("[data-depth]")) {
      const z = depth * (Number(layer.dataset.depth) || 0) * raised
      layer.style.transform =
        Math.abs(z) < 0.01 ? "" : `translate3d(${(s.x * way * z * 0.2).toFixed(2)}px, ${(s.y * way * z * 0.2).toFixed(2)}px, ${z.toFixed(2)}px)`
    }
  }, [tilt, lift, sheen, depth, reverse])

  // Props changed, or motion was turned off: draw the card as it now stands.
  React.useEffect(() => {
    if (reduced) {
      const s = state.current
      s.x = s.y = s.h = s.vx = s.vy = s.vh = s.nx = s.ny = s.nh = 0
      setAwake(false)
    }
    write()
  }, [reduced, write])

  const aim = (event: React.PointerEvent) => {
    const box = outer.current?.getBoundingClientRect()
    const card = surface.current
    if (!box || !card || reduced) return
    if (!touched) setTouched(true)
    const s = state.current
    // The card's own box at rest, so the lean never changes what counts as over it.
    const el = outer.current as HTMLDivElement
    const nx = (((event.clientX - box.left) / Math.max(box.width, 1) - card.offsetLeft / Math.max(el.offsetWidth, 1)) / Math.max(card.offsetWidth / Math.max(el.offsetWidth, 1), 0.001)) * 2 - 1
    const ny = (((event.clientY - box.top) / Math.max(box.height, 1) - card.offsetTop / Math.max(el.offsetHeight, 1)) / Math.max(card.offsetHeight / Math.max(el.offsetHeight, 1), 0.001)) * 2 - 1
    const over = Math.abs(nx) <= 1.06 && Math.abs(ny) <= 1.06
    s.nx = over ? clamp(nx, -1, 1) : 0
    s.ny = over ? clamp(ny, -1, 1) : 0
    s.nh = over ? 1 : 0
    setAwake(true)
  }
  const release = () => {
    const s = state.current
    s.nx = s.ny = s.nh = 0
  }

  useFrame(
    outer,
    (time, delta) => {
      const s = state.current
      if (swaying) {
        const ease = clamp(time / 1.6)
        s.nx = Math.sin(time * 0.7) * 0.85 * ease
        s.ny = Math.sin(time * 0.53 + 1.1) * 0.6 * ease
      }
      let left = delta
      while (left > 0) {
        const dt = Math.min(left, 1 / 120)
        s.vx += (-STIFFNESS * (s.x - s.nx) - DAMPING * s.vx) * dt
        s.vy += (-STIFFNESS * (s.y - s.ny) - DAMPING * s.vy) * dt
        s.vh += (-STIFFNESS * (s.h - s.nh) - DAMPING * 1.5 * s.vh) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        s.h += s.vh * dt
        left -= dt
      }
      const near = (a: number, b: number, v: number) => Math.abs(a - b) < 0.0015 && Math.abs(v) < 0.01
      if (!swaying && near(s.x, s.nx, s.vx) && near(s.y, s.ny, s.vy) && near(s.h, s.nh, s.vh)) {
        s.x = s.nx
        s.y = s.ny
        s.h = s.nh
        s.vx = s.vy = s.vh = 0
        setAwake(false)
      }
      write()
    },
    (awake || swaying) && !reduced
  )

  return (
    <div
      ref={outer}
      className="relative grid grid-cols-[minmax(0,1fr)] justify-items-center"
      style={{ perspective: `${perspective}px` }}
      onPointerMove={aim}
      onPointerLeave={release}
      onPointerCancel={release}
    >
      <div
        ref={surface}
        className={cn("relative", className)}
        style={{ transformStyle: "preserve-3d", transform: "rotateX(0deg) rotateY(0deg) scale(1)", boxShadow: shadowOf(0, 0, 0) }}
      >
        {children}
        <span
          ref={band}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[inherit]"
          style={{
            opacity: clamp(sheen) * 0.35,
            backgroundImage: `linear-gradient(105deg, transparent 38%, color-mix(in oklab, ${sheenColor} 20%, transparent) 47%, color-mix(in oklab, color-mix(in oklab, var(--ring) 50%, var(--foreground)) 26%, transparent) 50%, color-mix(in oklab, ${sheenColor} 20%, transparent) 53%, transparent 62%)`,
            backgroundSize: "300% 100%",
            backgroundPosition: "50% 0",
          }}
        />
      </div>
    </div>
  )
}
