"use client"

// designlang effects: Pointer glow.
// Written for the library; no third-party code.
// A card or section lit by a soft glow that follows the pointer: a wash of
// colour inside, and a brighter line on the part of the border nearest the
// pointer. Cards side by side each answer as the pointer nears them, and when
// no pointer is about the light drifts across them slowly on its own.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useInView, useReducedMotion } from "./lib/fx"

// One pointer listener on the window for every glow on the page.
const hub = { x: 0, y: 0, live: false, users: 0 }
const hubMove = (event: PointerEvent) => {
  hub.x = event.clientX
  hub.y = event.clientY
  hub.live = true
}
const hubGone = () => {
  hub.live = false
}
// A finger leaves no pointer behind when it lifts.
const hubUp = (event: PointerEvent) => {
  if (event.pointerType === "touch") hub.live = false
}
function joinHub() {
  if (hub.users++ === 0) {
    window.addEventListener("pointermove", hubMove, { passive: true })
    window.addEventListener("pointerup", hubUp, { passive: true })
    window.addEventListener("pointercancel", hubGone, { passive: true })
    window.addEventListener("blur", hubGone)
    document.documentElement.addEventListener("pointerleave", hubGone)
  }
  return () => {
    if (--hub.users > 0) return
    window.removeEventListener("pointermove", hubMove)
    window.removeEventListener("pointerup", hubUp)
    window.removeEventListener("pointercancel", hubGone)
    window.removeEventListener("blur", hubGone)
    document.documentElement.removeEventListener("pointerleave", hubGone)
    hub.live = false
  }
}

// The mask only uses the alpha of these, never their colour.
const SOLID = "linear-gradient(black, black)"
const RING_MASK = `${SOLID} content-box, ${SOLID}`

export type PointerGlowProps = {
  /** Width of the glow, in pixels. */
  size?: number
  /** How strong the light is, from 0 to 1. */
  strength?: number
  /** Colour of the light inside. Any CSS colour. */
  color?: string
  /** Colour of the light on the border. */
  lineColor?: string
  /** Light the border nearest the pointer as well. */
  border?: boolean
  /** Seconds the glow takes to catch up with the pointer. */
  smooth?: number
  /** Drift across the cards when there is no pointer. */
  idle?: boolean
  /** The element to render. */
  as?: React.ElementType
  className?: string
  children?: React.ReactNode
}

export function PointerGlow({
  size = 320,
  strength = 0.6,
  color = "var(--primary)",
  lineColor = "var(--ring)",
  border = true,
  smooth = 0.12,
  idle = true,
  as: Tag = "div",
  className,
  children,
}: PointerGlowProps) {
  const ref = React.useRef<HTMLElement>(null)
  const reduced = useReducedMotion()
  const inView = useInView(ref, { margin: "200px" })
  const running = inView && !reduced
  const glow = React.useRef({ x: 0, y: 0, o: 0 })

  React.useEffect(() => {
    if (!running) return
    return joinHub()
  }, [running])

  // The lit ring is as wide as the element's own border.
  React.useEffect(() => {
    const el = ref.current
    if (el) el.style.setProperty("--fx-pointer-glow-b", getComputedStyle(el).borderTopWidth || "1px")
  }, [className, border])

  React.useEffect(() => {
    if (running) return
    glow.current.o = 0
    ref.current?.style.setProperty("--fx-pointer-glow-o", "0")
  }, [running])

  useFrame(
    ref,
    (_time, delta) => {
      const el = ref.current
      if (!el) return
      const g = glow.current
      const drifting = idle && !hub.live
      if (!drifting && !hub.live && g.o < 0.004) return
      const box = el.getBoundingClientRect()
      let x = hub.x
      let y = hub.y
      let lit = 0
      if (hub.live) {
        const outside = Math.hypot(Math.max(0, box.left - x, x - box.right), Math.max(0, box.top - y, y - box.bottom))
        lit = clamp(1 - outside / (size * 0.7))
      } else if (drifting) {
        // One spot crossing the shared parent, so neighbours light in turn.
        const around = (el.parentElement || el).getBoundingClientRect()
        const t = performance.now() / 1000
        x = around.left + around.width * (0.5 + 0.47 * Math.sin(t * 0.8))
        y = around.top + around.height * (0.5 + 0.34 * Math.sin(t * 1.17 + 1.3))
        const outside = Math.hypot(Math.max(0, box.left - x, x - box.right), Math.max(0, box.top - y, y - box.bottom))
        lit = clamp(1 - outside / (size * 0.7))
      }
      const toX = x - box.left
      const toY = y - box.top
      if (lit > 0) {
        // A glow that was dark appears where the pointer is; it does not slide in.
        const k = g.o < 0.01 ? 1 : 1 - Math.exp(-delta / Math.max(smooth, 0.001))
        g.x += (toX - g.x) * k
        g.y += (toY - g.y) * k
      }
      g.o += (lit - g.o) * (1 - Math.exp(-delta / 0.16))
      if (g.o < 0.004 && lit === 0) g.o = 0
      el.style.setProperty("--fx-pointer-glow-x", `${g.x.toFixed(1)}px`)
      el.style.setProperty("--fx-pointer-glow-y", `${g.y.toFixed(1)}px`)
      el.style.setProperty("--fx-pointer-glow-o", g.o.toFixed(3))
    },
    running
  )

  const s = clamp(strength)
  const at = "var(--fx-pointer-glow-x, 50%) var(--fx-pointer-glow-y, 0px)"
  const edge = "var(--fx-pointer-glow-b, 1px)"
  const atRing = `calc(var(--fx-pointer-glow-x, 50%) + ${edge}) calc(var(--fx-pointer-glow-y, 0px) + ${edge})`
  // Leaning the colour toward the text colour keeps it visible on any page:
  // lighter on a dark one, deeper on a light one.
  const wash = `color-mix(in oklab, color-mix(in oklab, ${color} 78%, var(--foreground)) ${Math.round(14 + s * 56)}%, transparent)`
  const line = `color-mix(in oklab, ${lineColor} ${Math.round(60 + s * 40)}%, transparent)`

  return (
    <Tag ref={ref} className={cn("relative isolate", className)}>
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit]"
        style={{
          opacity: "var(--fx-pointer-glow-o, 0)",
          background: `radial-gradient(circle ${size / 2}px at ${at}, ${wash}, transparent 100%)`,
        }}
      />
      {border ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -z-10 rounded-[inherit]"
          style={{
            inset: `calc(-1 * ${edge})`,
            padding: edge,
            opacity: "var(--fx-pointer-glow-o, 0)",
            background: `radial-gradient(circle ${size * 0.45}px at ${atRing}, ${line}, transparent 100%)`,
            filter: `drop-shadow(0 0 8px ${line})`,
            WebkitMask: RING_MASK,
            WebkitMaskComposite: "xor",
            mask: RING_MASK,
            maskComposite: "exclude",
          }}
        />
      ) : null}
      {children}
    </Tag>
  )
}
