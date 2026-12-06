"use client"

// designlang effects: Magnetic pull.
// Written for the library; no third-party code.
// A wrapper that makes the control inside it lean toward the pointer when the
// pointer comes near, on a small damped spring: it overshoots a little and
// settles when the pointer goes away. Mark the label inside the control with
// data-pull-inner and it travels a little further than the shell, for depth.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useInView, useReducedMotion } from "./lib/fx"

export type MagneticPullProps = {
  /** How far the control follows the pointer: 0 is not at all, 1 is all the way. */
  strength?: number
  /** How far outside the control the pull starts, in pixels. */
  reach?: number
  /** Spring stiffness. Higher is quicker and tighter. */
  stiffness?: number
  /** Spring damping. Lower overshoots and wobbles more. */
  damping?: number
  /** Extra travel of the element marked data-pull-inner, as a share of the shell's. */
  inner?: number
  className?: string
  children?: React.ReactNode
}

export function MagneticPull({
  strength = 0.35,
  reach = 60,
  stiffness = 180,
  damping = 14,
  inner = 0.4,
  className,
  children,
}: MagneticPullProps) {
  const ref = React.useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref)
  // The loop only runs while the spring has somewhere to go.
  const [awake, setAwake] = React.useState(false)
  const spring = React.useRef({ x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 })

  const write = React.useCallback(
    (x: number, y: number) => {
      const el = ref.current
      if (!el) return
      const still = x === 0 && y === 0
      el.style.transform = still ? "" : `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
      const label = el.querySelector<HTMLElement>("[data-pull-inner]")
      if (label) {
        // The label never travels far enough to leave the shell.
        const most = Math.min(el.offsetWidth, el.offsetHeight) * 0.22
        const far = Math.hypot(x, y) * inner
        const k = far > most ? (most / far) * inner : inner
        label.style.transform = still || !inner ? "" : `translate3d(${(x * k).toFixed(2)}px, ${(y * k).toFixed(2)}px, 0)`
      }
    },
    [inner]
  )

  React.useEffect(() => {
    const el = ref.current
    const s = spring.current
    if (!el || reduced || !inView) return
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return
      const box = el.getBoundingClientRect()
      // The box includes the lean so far; take it off to get the resting box.
      const dx = event.clientX - (box.left - s.x + box.width / 2)
      const dy = event.clientY - (box.top - s.y + box.height / 2)
      const outside = Math.hypot(Math.max(0, Math.abs(dx) - box.width / 2), Math.max(0, Math.abs(dy) - box.height / 2))
      const near = reach > 0 ? clamp(1 - outside / reach) : outside === 0 ? 1 : 0
      // Smooth at both ends, so the pull neither starts nor stops with a jolt.
      const pull = near * near * (3 - 2 * near)
      s.tx = dx * strength * pull
      s.ty = dy * strength * pull
      if (pull > 0 || s.x !== 0 || s.y !== 0) setAwake(true)
    }
    const release = () => {
      s.tx = 0
      s.ty = 0
    }
    window.addEventListener("pointermove", move, { passive: true })
    window.addEventListener("blur", release)
    document.documentElement.addEventListener("pointerleave", release)
    return () => {
      window.removeEventListener("pointermove", move)
      window.removeEventListener("blur", release)
      document.documentElement.removeEventListener("pointerleave", release)
      release()
    }
  }, [reduced, inView, strength, reach])

  // With reduced motion the control goes back to its place and stays there.
  React.useEffect(() => {
    if (!reduced) return
    const s = spring.current
    s.x = s.y = s.vx = s.vy = s.tx = s.ty = 0
    write(0, 0)
    setAwake(false)
  }, [reduced, write])

  useFrame(
    ref,
    (_time, delta) => {
      const s = spring.current
      // Small fixed steps keep a stiff spring steady on a slow frame.
      let left = delta
      while (left > 0) {
        const dt = Math.min(left, 1 / 120)
        s.vx += (-stiffness * (s.x - s.tx) - damping * s.vx) * dt
        s.vy += (-stiffness * (s.y - s.ty) - damping * s.vy) * dt
        s.x += s.vx * dt
        s.y += s.vy * dt
        left -= dt
      }
      const settled =
        Math.abs(s.x - s.tx) < 0.05 && Math.abs(s.y - s.ty) < 0.05 && Math.abs(s.vx) < 1 && Math.abs(s.vy) < 1
      if (settled) {
        s.x = s.tx
        s.y = s.ty
        s.vx = s.vy = 0
        setAwake(false)
      }
      write(s.x, s.y)
    },
    awake && !reduced
  )

  return (
    <span ref={ref} className={cn("inline-block", className)} style={awake ? { willChange: "transform" } : undefined}>
      {children}
    </span>
  )
}
