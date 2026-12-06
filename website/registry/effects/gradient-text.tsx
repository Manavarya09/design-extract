"use client"

// designlang effects: Moving gradient text.
// Written for the library; no third-party code.
// Text filled with a gradient of theme colours that drifts slowly through
// the letters, either along a line or turning about a point, with a soft
// bloom of the same colours behind it. The pointer can steer it: the drift
// turns to flow toward it, or the turning point follows.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

export type GradientTextProps = {
  text?: string
  /** The movement: a drift along a line, or a slow turn about a point. */
  mode?: "linear" | "conic"
  /** How fast it moves. 1 is one pass of the colours in about eight seconds. */
  speed?: number
  /** The direction the colours travel, in degrees. 90 is left to right. */
  angle?: number
  /** First colour. Any CSS colour; theme variables keep it on brand. */
  from?: string
  /** Middle colour. */
  via?: string
  /** Last colour. */
  to?: string
  /** How far one pass of the colours stretches, as a multiple of the text's size. */
  spread?: number
  /** How strong the bloom behind the letters is, from 0 (none) to 1. */
  glow?: number
  /** Let the pointer steer the gradient. */
  steer?: boolean
  /** The element to render, so a heading stays a heading. */
  as?: React.ElementType
  className?: string
  /** Used instead of `text` when given. Plain text works best. */
  children?: React.ReactNode
}

export function GradientText({
  text = "Booking that runs itself",
  mode = "linear",
  speed = 1,
  angle = 100,
  from = "var(--foreground)",
  via = "var(--primary)",
  to = "var(--ring)",
  spread = 1.5,
  glow = 0.55,
  steer = true,
  as: Tag = "span",
  className,
  children,
}: GradientTextProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  // Where the gradient is now, and where the pointer wants it.
  const state = React.useRef({ phase: 0, turn: angle, x: 50, y: 50, wantTurn: null as number | null, wantX: 50, wantY: 50 })

  React.useEffect(() => {
    const el = ref.current
    const now = state.current
    if (!el || reduced || !steer) return
    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect()
      if (!box.width || !box.height) return
      const dx = event.clientX - (box.left + box.width / 2)
      const dy = event.clientY - (box.top + box.height / 2)
      // Too close to the middle and the direction would spin; leave it be.
      now.wantTurn = Math.hypot(dx, dy) < 12 ? now.wantTurn : (Math.atan2(dx, -dy) * 180) / Math.PI
      now.wantX = clamp(((event.clientX - box.left) / box.width) * 100, -30, 130)
      now.wantY = clamp(((event.clientY - box.top) / box.height) * 100, -80, 180)
    }
    const leave = () => {
      now.wantTurn = null
      now.wantX = 50
      now.wantY = 50
    }
    window.addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    return () => {
      window.removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", leave)
      leave()
    }
  }, [reduced, steer])

  // With reduced motion the gradient goes back to its still, starting picture.
  React.useEffect(() => {
    const el = ref.current
    if (!el || !reduced) return
    for (const name of ["--fx-gp", "--fx-ga", "--fx-gx", "--fx-gy"]) el.style.removeProperty(name)
  }, [reduced])

  const cycles = Math.max(1, Math.round(2 / Math.max(spread, 0.25)))
  const period = clamp(spread, 0.25, 6) * 100

  useFrame(
    ref,
    (_, delta) => {
      const el = ref.current
      if (!el) return
      const now = state.current
      const ease = 1 - Math.exp(-delta * 4)
      now.phase = (now.phase + (delta * speed) / 8) % 1
      now.x = lerp(now.x, now.wantX, ease)
      now.y = lerp(now.y, now.wantY, ease)
      if (mode === "conic") {
        el.style.setProperty("--fx-ga", `${(angle + now.phase * 360).toFixed(2)}deg`)
        el.style.setProperty("--fx-gx", `${now.x.toFixed(2)}%`)
        el.style.setProperty("--fx-gy", `${now.y.toFixed(2)}%`)
        return
      }
      // Turn the short way round toward the pointer, or back to the set angle.
      const want = now.wantTurn === null ? angle : now.wantTurn
      now.turn += ((((want - now.turn) % 360) + 540) % 360 - 180) * ease
      el.style.setProperty("--fx-ga", `${now.turn.toFixed(2)}deg`)
      el.style.setProperty("--fx-gp", `${(-now.phase * period).toFixed(3)}%`)
    },
    !reduced
  )

  let picture: string
  if (mode === "conic") {
    const stops: string[] = []
    for (let i = 0; i < cycles; i++) {
      const at = (step: number) => `${(((i + step / 3) / cycles) * 100).toFixed(3)}%`
      stops.push(`${from} ${at(0)}`, `${via} ${at(1)}`, `${to} ${at(2)}`)
    }
    stops.push(`${from} 100%`)
    picture = `conic-gradient(from var(--fx-ga, ${angle}deg) at var(--fx-gx, 50%) var(--fx-gy, 50%), ${stops.join(", ")})`
  } else {
    const at = (step: number) => `calc(var(--fx-gp, 0%) + ${((period * step) / 3).toFixed(3)}%)`
    picture = `repeating-linear-gradient(var(--fx-ga, ${angle}deg), ${from} ${at(0)}, ${via} ${at(1)}, ${to} ${at(2)}, ${from} ${at(3)})`
  }

  const content = children ?? text
  // Both painted copies sit exactly over the real text; the padding lets
  // descenders and overhanging letters take the gradient too.
  const copy = "pointer-events-none absolute inset-0 -mx-[0.08em] -mb-[0.18em] px-[0.08em] pb-[0.18em] select-none"
  const paint: React.CSSProperties = {
    backgroundImage: picture,
    WebkitBackgroundClip: "text",
    backgroundClip: "text",
    WebkitTextFillColor: "transparent",
  }

  return (
    <Tag ref={ref} className={cn("relative inline-block text-foreground", className)}>
      {/* The real text: it keeps its place and a readable colour, and is painted by the copies below. */}
      <span style={{ WebkitTextFillColor: "transparent" }}>{content}</span>
      {glow > 0 ? (
        <span aria-hidden="true" className={cn(copy, "blur-[0.2em]")} style={{ ...paint, opacity: clamp(glow) }}>
          {content}
        </span>
      ) : null}
      <span aria-hidden="true" className={copy} style={paint}>
        {content}
      </span>
    </Tag>
  )
}
