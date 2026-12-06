"use client"

// designlang effects: Morphing cursor.
// Written for the library; no third-party code.
// Inside its area the pointer becomes a dot with a ring that trails it on a
// spring. Over an element with data-cursor-label the ring grows into a disc
// carrying that word; over data-cursor="hug" it snaps round the element's own
// box, corners included. Off for touch, keyboard and reduced motion.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, onThemeChange, readColor, rgba, useFrame, useReducedMotion } from "./lib/fx"

export type MorphingCursorProps = {
  /** Width of the ring at rest, in pixels. */
  size?: number
  /** How far the ring trails the pointer: roughly the seconds it takes to catch up. */
  lag?: number
  /** Colour of the dot, the ring and the labelled disc. Any CSS colour. */
  color?: string
  /** Colour of the word on the labelled disc. Left out, it is the page or text colour, whichever reads better. */
  labelColor?: string
  /** "difference" makes the cursor invert whatever is under it. */
  blend?: "normal" | "difference"
  /** Width of the labelled disc, in pixels. */
  labelSize?: number
  /** While no real pointer is inside, a ghost pointer visits each marked element in turn. */
  tour?: boolean
  className?: string
  /** The area the cursor lives in. Mark elements with data-cursor-label="View" or data-cursor="hug". */
  children?: React.ReactNode
}

type Spring = { at: number; speed: number }

const MARKED = "[data-cursor],[data-cursor-label]"
const HUG_MARGIN = 6

// One step of a damped spring. Split into short steps so a slow frame cannot
// make it overshoot wildly.
function pull(spring: Spring, to: number, stiffness: number, damping: number, delta: number) {
  const steps = Math.max(1, Math.ceil(delta / 0.008))
  const dt = delta / steps
  for (let i = 0; i < steps; i++) {
    const force = (to - spring.at) * stiffness * stiffness - spring.speed * 2 * damping * stiffness
    spring.speed += force * dt
    spring.at += spring.speed * dt
  }
}

export function MorphingCursor({
  size = 38,
  lag = 0.12,
  color = "var(--ring)",
  labelColor,
  blend = "normal",
  labelSize = 96,
  tour = false,
  className,
  children,
}: MorphingCursorProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const ring = React.useRef<HTMLDivElement>(null)
  const fill = React.useRef<HTMLDivElement>(null)
  const word = React.useRef<HTMLSpanElement>(null)
  const dot = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  // on: a real mouse is inside, so the system cursor is hidden.
  // awake: the frame loop is needed (a little longer than `on`, to fade out).
  const [on, setOn] = React.useState(false)
  const [awake, setAwake] = React.useState(false)
  const sleep = React.useRef(0)

  const live = React.useRef({
    real: false,
    x: 0,
    y: 0,
    down: false,
    target: null as Element | null,
    show: 0,
    dot: 1,
    fill: 0,
    word: 0,
    text: "",
    cx: { at: 0, speed: 0 },
    cy: { at: 0, speed: 0 },
    w: { at: size, speed: 0 },
    h: { at: size, speed: 0 },
    r: { at: size / 2, speed: 0 },
    radii: new WeakMap<Element, number>(),
    ghost: { list: [] as Element[], index: -1, phase: "travel", t: 0, fromX: 0, fromY: 0, x: 0, y: 0, placed: false },
  })

  // Difference only shows with a light colour, so a dark one is flipped; the
  // word is then a hole in the disc, showing the page through it. Without a
  // label colour, the word takes whichever of the page's two colours reads
  // better on the disc.
  const [ink, setInk] = React.useState<{ fill: string; hole: string } | null>(null)
  const [wordInk, setWordInk] = React.useState("var(--background)")
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const light = (c: number[]) => {
      const [r, g, b] = c.map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
      return 0.2126 * r + 0.7152 * g + 0.0722 * b
    }
    const read = () => {
      const c = readColor(el, color)
      const on = light(c)
      const apart = (css: string) => {
        const other = light(readColor(el, css))
        return (Math.max(on, other) + 0.05) / (Math.min(on, other) + 0.05)
      }
      setWordInk(apart("var(--background)") >= apart("var(--foreground)") ? "var(--background)" : "var(--foreground)")
      setInk(blend === "difference" ? { fill: rgba(on < 0.08 ? [255 - c[0], 255 - c[1], 255 - c[2]] : c), hole: rgba([0, 0, 0]) } : null)
    }
    read()
    return onThemeChange(read)
  }, [blend, color])

  React.useEffect(() => () => window.clearTimeout(sleep.current), [])

  const leave = React.useCallback(() => {
    const s = live.current
    if (!s.real) return
    s.real = false
    s.down = false
    s.target = null
    // The ghost carries on from where the pointer left.
    s.ghost.fromX = s.ghost.x = s.x
    s.ghost.fromY = s.ghost.y = s.y
    s.ghost.phase = "travel"
    s.ghost.t = 0
    setOn(false)
    window.clearTimeout(sleep.current)
    sleep.current = window.setTimeout(() => setAwake(false), 600)
  }, [])

  const move = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = root.current
    if (!el || reduced || event.pointerType === "touch") return
    const s = live.current
    const box = el.getBoundingClientRect()
    s.x = event.clientX - box.left
    s.y = event.clientY - box.top
    const over = (event.target as Element).closest?.(MARKED) || null
    s.target = over && el.contains(over) ? over : null
    if (!s.real) {
      s.real = true
      window.clearTimeout(sleep.current)
      setOn(true)
      setAwake(true)
    }
  }

  useFrame(
    root,
    (_, delta) => {
      const el = root.current
      const ringEl = ring.current
      const dotEl = dot.current
      const fillEl = fill.current
      const wordEl = word.current
      if (!el || !ringEl || !dotEl || !fillEl || !wordEl) return
      const s = live.current
      const box = el.getBoundingClientRect()
      let px = s.x
      let py = s.y
      let target = s.target
      let shown = s.real

      if (!s.real && tour) {
        const g = s.ghost
        if (!g.placed) {
          g.placed = true
          g.fromX = g.x = box.width / 2
          g.fromY = g.y = box.height / 2
        }
        if (g.index < 0 || !g.list[g.index] || !el.contains(g.list[g.index])) {
          g.list = Array.from(el.querySelectorAll(MARKED))
          g.index = g.list.length ? (g.index + 1 + g.list.length) % g.list.length : -1
        }
        const stop = g.index >= 0 ? g.list[g.index] : null
        if (stop) {
          shown = true
          g.t += delta
          const r = stop.getBoundingClientRect()
          const tx = r.left - box.left + r.width / 2
          const ty = r.top - box.top + r.height / 2
          if (g.phase === "travel") {
            const k = clamp(g.t / 1)
            const e = k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2
            // A slight arc, so it does not travel like a ruler.
            const bow = Math.sin(Math.PI * k) * 26
            g.x = lerp(g.fromX, tx, e) + bow * 0.4
            g.y = lerp(g.fromY, ty, e) - bow
            target = k > 0.78 ? stop : null
            if (k >= 1) {
              g.phase = "dwell"
              g.t = 0
            }
          } else {
            g.x = tx + Math.sin(g.t * 2.3) * Math.min(r.width * 0.16, 60)
            g.y = ty + Math.sin(g.t * 4.6) * Math.min(r.height * 0.08, 22)
            target = stop
            if (g.t > 1.5) {
              g.fromX = g.x
              g.fromY = g.y
              g.index = (g.index + 1) % g.list.length
              if (!el.contains(g.list[g.index])) g.index = -1
              g.phase = "travel"
              g.t = 0
            }
          }
          px = g.x
          py = g.y
        }
      }

      // What the ring should be right now.
      let toX = px
      let toY = py
      let toW = size
      let toH = size
      let toR = size / 2
      let toFill = 0
      let toWord = 0
      let toDot = 1
      const label = target?.getAttribute("data-cursor-label")
      if (target && target.getAttribute("data-cursor") === "hug") {
        const r = target.getBoundingClientRect()
        let corner = s.radii.get(target)
        if (corner === undefined) {
          corner = parseFloat(getComputedStyle(target).borderTopLeftRadius) || 0
          s.radii.set(target, corner)
        }
        toW = r.width + HUG_MARGIN * 2
        toH = r.height + HUG_MARGIN * 2
        toR = Math.min(corner + HUG_MARGIN, Math.min(toW, toH) / 2)
        const mx = r.left - box.left + r.width / 2
        const my = r.top - box.top + r.height / 2
        toX = mx + (px - mx) * 0.1
        toY = my + (py - my) * 0.1
        toFill = blend === "difference" ? 1 : 0.16
        toDot = blend === "difference" ? 0 : 0.75
      } else if (label) {
        toW = toH = labelSize
        toR = labelSize / 2
        toFill = 1
        toWord = 1
        toDot = 0
        if (s.text !== label) wordEl.textContent = s.text = label
      }
      if (s.down) {
        toW *= 0.88
        toH *= 0.88
      }

      if (shown && s.show < 0.02) {
        // Appearing: start at the pointer, not wherever it was last.
        s.cx = { at: px, speed: 0 }
        s.cy = { at: py, speed: 0 }
      }
      const follow = 1.9 / clamp(lag, 0.02, 1)
      pull(s.cx, toX, follow, 0.8, delta)
      pull(s.cy, toY, follow, 0.8, delta)
      pull(s.w, toW, 15, 0.62, delta)
      pull(s.h, toH, 15, 0.62, delta)
      pull(s.r, toR, 15, 0.8, delta)
      const ease = 1 - Math.exp(-delta * 12)
      s.show += ((shown ? 1 : 0) - s.show) * ease
      s.dot += (toDot - s.dot) * ease
      s.fill += (toFill - s.fill) * ease
      s.word += (toWord - s.word) * (1 - Math.exp(-delta * (toWord ? 9 : 20)))

      const w = Math.max(s.w.at, 2)
      const h = Math.max(s.h.at, 2)
      ringEl.style.width = `${w}px`
      ringEl.style.height = `${h}px`
      ringEl.style.borderRadius = `${clamp(s.r.at, 0, Math.min(w, h) / 2)}px`
      ringEl.style.transform = `translate3d(${s.cx.at - w / 2}px,${s.cy.at - h / 2}px,0) scale(${0.3 + 0.7 * s.show})`
      ringEl.style.opacity = String(clamp(s.show))
      fillEl.style.opacity = String(clamp(s.fill))
      wordEl.style.opacity = String(clamp(s.word))
      wordEl.style.transform = `scale(${0.6 + 0.4 * clamp(s.word)})`
      wordEl.style.fontSize = `${Math.max(11, labelSize * 0.17)}px`
      dotEl.style.transform = `translate3d(${px - 4}px,${py - 4}px,0) scale(${clamp(s.dot * s.show, 0, 1.2)})`
      dotEl.style.opacity = String(clamp(s.show))
    },
    !reduced && (tour || awake)
  )

  const paint = ink ? ink.fill : color
  const mixBlendMode = ink ? ("difference" as const) : undefined
  return (
    <div
      ref={root}
      className={cn("relative", on && !reduced && "fx-morphing-cursor-on", className)}
      onPointerMove={move}
      onPointerLeave={leave}
      onPointerCancel={leave}
      onPointerDown={() => {
        live.current.down = live.current.real
      }}
      onPointerUp={() => {
        live.current.down = false
      }}
      onKeyDown={leave}
    >
      {children}
      {reduced ? null : (
        <>
          <style>{".fx-morphing-cursor-on,.fx-morphing-cursor-on *{cursor:none}"}</style>
          {/* No z-index here on purpose: a layer of its own would stop the blend reaching the page. */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <div
              ref={ring}
              className="absolute top-0 left-0 grid place-items-center border-[1.5px] opacity-0"
              style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: paint,
                mixBlendMode,
                boxShadow: ink ? undefined : `0 0 26px color-mix(in oklab, ${color} 50%, transparent)`,
              }}
            >
              <div ref={fill} className="absolute -inset-px opacity-0" style={{ background: paint, borderRadius: "inherit" }} />
              <span
                ref={word}
                className="relative font-semibold tracking-wide whitespace-nowrap uppercase opacity-0"
                style={{ color: ink ? ink.hole : labelColor || wordInk }}
              />
            </div>
            <div
              ref={dot}
              className="absolute top-0 left-0 size-2 rounded-full opacity-0"
              style={{ background: paint, mixBlendMode }}
            />
          </div>
        </>
      )}
    </div>
  )
}
