"use client"

// designlang effects: Spotlight CTA.
// Written for the library; no third-party code.
// A closing call to action. A huge two-line headline sits on a panel whose
// fine grid of dots or lines only shows where a soft light falls, and the
// light follows the pointer (it drifts on its own while no pointer is near).
// A faint grain sits over everything. The main button leans toward the
// pointer on a damped spring and settles back when it leaves. With reduced
// motion the light rests in the middle and the button stays put.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type SpotlightCtaProps = {
  /** The headline. A | character starts the second line. */
  headline?: string
  /** Radius of the light that reveals the grid, in pixels. */
  radius?: number
  /** How far the main button leans toward the pointer: 0 is not at all, 1 is all the way. */
  magnet?: number
  /** The pattern the light reveals. */
  grid?: "dots" | "lines" | "none"
  /** The colour of the light and the edge highlight. Any CSS colour. */
  accent?: string
  className?: string
}

// Grain: fractal noise turned grey, as a small tile. No colours in it.
const GRAIN =
  "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/><feColorMatrix type='saturate' values='0'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>\")"

function pattern(grid: SpotlightCtaProps["grid"], ink: string) {
  if (grid === "lines")
    return {
      backgroundImage: `linear-gradient(to right, ${ink} 1px, transparent 1px), linear-gradient(to bottom, ${ink} 1px, transparent 1px)`,
      backgroundSize: "44px 44px",
      backgroundPosition: "center center",
    }
  return {
    backgroundImage: `radial-gradient(circle at center, ${ink} 1px, transparent 1.6px)`,
    backgroundSize: "22px 22px",
    backgroundPosition: "center center",
  }
}

const REACH = 90

export function SpotlightCta({
  headline = "Your next incident,|already explained.",
  radius = 360,
  magnet = 0.4,
  grid = "dots",
  accent = "var(--primary)",
  className,
}: SpotlightCtaProps) {
  const reduced = useReducedMotion()
  const root = React.useRef<HTMLDivElement>(null)
  const pull = React.useRef<HTMLSpanElement>(null)
  const label = React.useRef<HTMLSpanElement>(null)
  const titleId = React.useId()
  const s = React.useRef({
    // The light: where it is, where it is going, and when a pointer last moved.
    x: -1, y: -1, tx: 0, ty: 0, seen: -10,
    // The button's spring.
    bx: 0, by: 0, vx: 0, vy: 0, gx: 0, gy: 0,
    clock: 0,
  })

  const lines = headline.split("|").map((line) => line.trim()).filter(Boolean)
  const [first, ...rest] = lines.length ? lines : [""]

  React.useEffect(() => {
    const el = root.current
    if (!el || reduced) return
    const state = s.current
    const move = (event: PointerEvent) => {
      const box = el.getBoundingClientRect()
      const x = event.clientX - box.left
      const y = event.clientY - box.top
      const inside = x >= -40 && y >= -40 && x <= box.width + 40 && y <= box.height + 40
      if (inside) {
        state.tx = x
        state.ty = y
        state.seen = state.clock
      }
      // The button only answers a mouse or a pen: on touch it would jump.
      const button = pull.current
      if (!button || event.pointerType === "touch") return
      const b = button.getBoundingClientRect()
      const dx = event.clientX - (b.left - state.bx + b.width / 2)
      const dy = event.clientY - (b.top - state.by + b.height / 2)
      const outside = Math.hypot(Math.max(0, Math.abs(dx) - b.width / 2), Math.max(0, Math.abs(dy) - b.height / 2))
      const near = clamp(1 - outside / REACH)
      const k = near * near * (3 - 2 * near) * magnet
      state.gx = dx * k
      state.gy = dy * k
    }
    const release = () => {
      state.gx = 0
      state.gy = 0
      state.seen = -10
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
  }, [reduced, magnet])

  // Reduced motion: the light in the middle, the button in its place.
  React.useEffect(() => {
    if (!reduced) return
    const el = root.current
    const state = s.current
    state.bx = state.by = state.vx = state.vy = state.gx = state.gy = 0
    state.x = -1
    if (el) {
      el.style.setProperty("--fx-x", "50%")
      el.style.setProperty("--fx-y", "42%")
    }
    if (pull.current) pull.current.style.transform = ""
    if (label.current) label.current.style.transform = ""
  }, [reduced])

  useFrame(
    root,
    (time, delta) => {
      const el = root.current
      if (!el) return
      const state = s.current
      state.clock = time
      const w = el.clientWidth
      const h = el.clientHeight
      // No pointer for a while: the light wanders slowly over the headline.
      if (time - state.seen > 1.6) {
        state.tx = w * (0.5 + 0.32 * Math.sin(time * 0.37))
        state.ty = h * (0.42 + 0.22 * Math.sin(time * 0.53 + 1.1))
      }
      if (state.x < 0) {
        state.x = state.tx
        state.y = state.ty
      }
      const ease = 1 - Math.exp(-delta * 7)
      state.x += (state.tx - state.x) * ease
      state.y += (state.ty - state.y) * ease
      el.style.setProperty("--fx-x", `${state.x.toFixed(1)}px`)
      el.style.setProperty("--fx-y", `${state.y.toFixed(1)}px`)

      // The button: a stiff, slightly underdamped spring in small steps.
      let left = delta
      while (left > 0) {
        const dt = Math.min(left, 1 / 120)
        state.vx += (-170 * (state.bx - state.gx) - 13 * state.vx) * dt
        state.vy += (-170 * (state.by - state.gy) - 13 * state.vy) * dt
        state.bx += state.vx * dt
        state.by += state.vy * dt
        left -= dt
      }
      const still = Math.abs(state.bx) < 0.05 && Math.abs(state.by) < 0.05 && !state.gx && !state.gy
      if (pull.current) pull.current.style.transform = still ? "" : `translate3d(${state.bx.toFixed(2)}px, ${state.by.toFixed(2)}px, 0)`
      if (label.current) label.current.style.transform = still ? "" : `translate3d(${(state.bx * 0.35).toFixed(2)}px, ${(state.by * 0.35).toFixed(2)}px, 0)`
    },
    !reduced
  )

  const lit = `radial-gradient(${radius}px circle at var(--fx-x) var(--fx-y), black 0%, transparent 100%)`

  return (
    <section aria-labelledby={titleId} className={cn("bg-background px-4 py-16 text-foreground sm:px-8", className)}>
      <div
        ref={root}
        className="relative isolate mx-auto max-w-6xl overflow-hidden rounded-card border border-border bg-card px-6 py-20 text-center sm:px-12 sm:py-28"
        style={{ ["--fx-x" as string]: "50%", ["--fx-y" as string]: "42%" } as React.CSSProperties}
      >
        {/* Light, grid and grain: decoration only. */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div
            className="absolute inset-0"
            style={{ background: `radial-gradient(${radius * 1.15}px circle at var(--fx-x) var(--fx-y), color-mix(in oklab, ${accent} 20%, transparent), transparent 70%)` }}
          />
          {grid !== "none" ? (
            <>
              <div className="absolute inset-0 opacity-[0.07]" style={pattern(grid, "var(--foreground)")} />
              <div
                className="absolute inset-0 opacity-60"
                style={{
                  ...pattern(grid, `color-mix(in oklab, ${accent} 55%, var(--foreground))`),
                  maskImage: lit,
                  WebkitMaskImage: lit,
                }}
              />
            </>
          ) : null}
          <div className="absolute inset-0 opacity-[0.14] mix-blend-overlay" style={{ backgroundImage: GRAIN, backgroundSize: "180px 180px" }} />
          <div
            className="absolute inset-x-0 top-0 h-px"
            style={{ background: `linear-gradient(90deg, transparent, color-mix(in oklab, ${accent} 70%, transparent), transparent)` }}
          />
          <div className="absolute inset-x-[12%] bottom-0 h-40 rounded-[50%] bg-background opacity-50 blur-3xl" />
        </div>

        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-background/60 px-3 py-1 text-xs font-medium text-muted-foreground backdrop-blur">
          <span aria-hidden="true" className="size-1.5 rounded-full" style={{ background: accent }} />
          Tideline for engineering teams
        </p>
        <h2 id={titleId} className="mx-auto mt-7 max-w-[16ch] text-[clamp(2.6rem,8vw,6.25rem)] leading-[0.95] font-pack-display tracking-[-0.045em] text-balance">
          <span className="block">{first}</span>
          {rest.length ? <span className="block text-muted-foreground">{rest.join(" ")}</span> : null}
        </h2>
        <p className="mx-auto mt-6 max-w-[46ch] text-body text-muted-foreground">
          Connect your first service in about four minutes. Bring your logs, traces and deploys; keep the tools your team already uses.
        </p>

        <div className="mt-10 flex flex-col items-center justify-center gap-5 sm:flex-row sm:gap-7">
          <span ref={pull} className="inline-block will-change-transform">
            <a
              href="#start"
              className="group inline-flex h-12 items-center gap-2 rounded-button bg-primary px-6 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              style={{ boxShadow: `0 0 0 1px color-mix(in oklab, var(--primary) 70%, var(--foreground)), 0 10px 30px -12px color-mix(in oklab, ${accent} 70%, transparent)` }}
            >
              <span ref={label} className="inline-flex items-center gap-2">
                Start with Tideline
                <svg aria-hidden="true" viewBox="0 0 16 16" className="size-4 transition-[translate] duration-300 motion-reduce:transition-none group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <path d="M3 8h10M9 4l4 4-4 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
            </a>
          </span>
          <a
            href="#walkthrough"
            className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            Book a walkthrough with an engineer
          </a>
        </div>

        <p className="mt-12 text-xs text-muted-foreground">OpenTelemetry native · EU and US regions · SOC 2 Type II</p>
      </div>
    </section>
  )
}
