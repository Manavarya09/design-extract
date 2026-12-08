"use client"

// designlang effects: Orbit integrations.
// Written for the library; no third-party code.
// An integrations section: a heading, a short paragraph and a button on one
// side; on the other, the product's mark at the centre of two or three
// hairline rings, with integration badges circling it at different speeds
// and in alternating directions. Faint lines run from every badge to the
// centre with a small pulse travelling inward along each. Pointing at a
// badge eases the orbits to a stop and lights its line. The badges are drawn
// monogram tiles with names, not anyone's logo. With reduced motion the
// badges sit still in their places and nothing pulses.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type OrbitIntegrationsProps = {
  /** How fast the badges go round. 1 is one slow turn of the inner ring in about 50 seconds. */
  speed?: number
  /** Number of rings, 2 or 3. */
  ringCount?: number
  /** Whether pointing at a badge stops the orbits. */
  pauseOnHover?: boolean
  /** Colour of the mark, the pulses and a pointed-at badge. */
  color?: string
  /** Whether the lines from the badges to the centre are drawn. */
  showLines?: boolean
  eyebrow?: string
  heading?: string
  text?: string
  cta?: string
  className?: string
}

type Ring = { r: number; turn: number; items: string[] }

// Radius as a share of the stage's width, and how fast and which way each ring turns.
const THREE: Ring[] = [
  { r: 0.2, turn: 1, items: ["Postgres", "Slack"] },
  { r: 0.32, turn: -0.65, items: ["GitHub", "Kafka", "Stripe"] },
  { r: 0.44, turn: 0.42, items: ["Vercel", "Redis", "Kubernetes", "Jira"] },
]
const TWO: Ring[] = [
  { r: 0.25, turn: 1, items: ["Postgres", "Slack", "Kafka"] },
  { r: 0.42, turn: -0.55, items: ["GitHub", "Stripe", "Vercel", "Redis", "Kubernetes"] },
]

const MONOGRAM: Record<string, string> = {
  Postgres: "Pg",
  Slack: "Sl",
  GitHub: "Gh",
  Kafka: "Kf",
  Stripe: "St",
  Vercel: "Vc",
  Redis: "Rd",
  Kubernetes: "K8",
  Jira: "Ji",
}
// Generic tile shapes, so the badges do not look like one stamp repeated.
const SHAPES = ["rounded-lg", "rounded-full", "rounded-[3px]"]

// One turn of the inner ring in about 50 seconds at speed 1, in radians a second.
const BASE = (Math.PI * 2) / 50

export function OrbitIntegrations({
  speed = 1,
  ringCount = 3,
  pauseOnHover = true,
  color = "var(--primary)",
  showLines = true,
  eyebrow = "Integrations",
  heading = "Plugs into the stack you already run",
  text = "Tideline reads from your databases, queues and CI, and writes back to the chat and ticket tools your team already lives in. Most teams connect their first source in under ten minutes.",
  cta = "Browse all integrations",
  className,
}: OrbitIntegrationsProps) {
  const rings = ringCount <= 2 ? TWO : THREE
  const badges = React.useMemo(
    () => rings.flatMap((ring, k) => ring.items.map((name, s) => ({ name, ring: k, slot: s, of: ring.items.length, r: ring.r }))),
    [rings]
  )
  const reduced = useReducedMotion()
  const [hovered, setHovered] = React.useState<number | null>(null)

  const stage = React.useRef<HTMLDivElement>(null)
  const tiles = React.useRef<(HTMLSpanElement | null)[]>([])
  const lines = React.useRef<(SVGLineElement | null)[]>([])
  const pulses = React.useRef<(SVGLineElement | null)[]>([])
  const motion = React.useRef({ size: 0, angles: [0, 0, 0], pace: 1, clock: 0 })

  // Put every badge, line and pulse where it belongs right now.
  const place = React.useCallback(() => {
    const m = motion.current
    badges.forEach((badge, j) => {
      const a = m.angles[badge.ring] + (badge.slot / badge.of) * Math.PI * 2 + badge.ring * 0.7 - Math.PI / 2
      const cos = Math.cos(a)
      const sin = Math.sin(a)
      const tile = tiles.current[j]
      if (tile) tile.style.transform = `translate(-50%, -50%) translate3d(${(cos * badge.r * m.size).toFixed(2)}px, ${(sin * badge.r * m.size).toFixed(2)}px, 0)`
      const x = (50 + cos * badge.r * 100).toFixed(3)
      const y = (50 + sin * badge.r * 100).toFixed(3)
      for (const line of [lines.current[j], pulses.current[j]]) {
        if (!line) continue
        line.setAttribute("x1", x)
        line.setAttribute("y1", y)
      }
      const pulse = pulses.current[j]
      if (pulse) {
        // A short dash travelling from the badge to the centre, faded at both ends.
        const p = ((m.clock * 26 + j * 19) % 112) - 10
        pulse.style.strokeDashoffset = (-p).toFixed(2)
        pulse.style.strokeOpacity = Math.sin(Math.PI * clamp((p + 10) / 112)).toFixed(3)
      }
    })
  }, [badges])

  // The stage's size, measured, and a first placing (the only one with reduced motion).
  React.useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const fit = () => {
      motion.current.size = el.offsetWidth
      place()
    }
    fit()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit)
    observer?.observe(el)
    return () => observer?.disconnect()
  }, [place, showLines, reduced])

  const hold = pauseOnHover && hovered !== null

  useFrame(
    stage,
    (_, delta) => {
      const m = motion.current
      m.pace += ((hold ? 0 : 1) - m.pace) * (1 - Math.exp(-delta * 6))
      rings.forEach((ring, k) => {
        m.angles[k] += BASE * speed * ring.turn * delta * m.pace
      })
      m.clock += delta
      place()
    },
    !reduced
  )

  return (
    <section className={cn("overflow-hidden bg-background px-5 py-20 text-foreground sm:px-8 sm:py-28", className)}>
      <div className="mx-auto grid max-w-6xl items-center gap-14 md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] md:gap-10">
        <div>
          {eyebrow ? <p className="text-sm font-medium text-muted-foreground">{eyebrow}</p> : null}
          <h2 className="mt-3 max-w-[14ch] font-pack-display text-[clamp(2rem,4.6vw,3.4rem)] leading-[1.02] tracking-[-0.035em] text-balance">{heading}</h2>
          <p className="mt-5 max-w-[46ch] text-base text-muted-foreground text-pretty sm:text-lg">{text}</p>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href="#integrations"
              className="inline-flex h-11 items-center rounded-button bg-primary px-5 text-sm font-medium text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {cta}
            </a>
            <a
              href="#api"
              className="inline-flex h-11 items-center rounded-button border border-border bg-background px-5 text-sm font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Read the API docs
            </a>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-5 gap-y-2 border-t border-border pt-5 font-mono text-xs text-muted-foreground">
            <li>140 integrations</li>
            <li>OpenTelemetry native</li>
            <li>Terraform provider</li>
          </ul>
          <p className="sr-only">Works with {badges.map((b) => b.name).join(", ")} and more.</p>
        </div>

        <div ref={stage} aria-hidden="true" className="relative mx-auto aspect-square w-full max-w-[34rem]">
          {/* Soft light under the mark. */}
          <div
            className="absolute inset-[22%] rounded-full"
            style={{ background: `radial-gradient(closest-side, color-mix(in oklab, ${color} 26%, transparent), transparent)` }}
          />
          {rings.map((ring, k) => (
            <div
              key={ring.r}
              className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border border-border"
              style={{ width: `${ring.r * 200}%`, height: `${ring.r * 200}%`, opacity: 1 - k * 0.22 }}
            />
          ))}

          {showLines ? (
            <svg viewBox="0 0 100 100" className="absolute inset-0 size-full overflow-visible">
              {badges.map((badge, j) => (
                <g key={badge.name}>
                  <line
                    ref={(node) => {
                      lines.current[j] = node
                    }}
                    x1="50"
                    y1="50"
                    x2="50"
                    y2="50"
                    vectorEffect="non-scaling-stroke"
                    style={{ stroke: hovered === j ? color : "var(--border)", strokeWidth: hovered === j ? 1.5 : 1 }}
                  />
                  {reduced ? null : (
                    <line
                      ref={(node) => {
                        pulses.current[j] = node
                      }}
                      x1="50"
                      y1="50"
                      x2="50"
                      y2="50"
                      pathLength={100}
                      strokeDasharray="10 90"
                      strokeLinecap="round"
                      vectorEffect="non-scaling-stroke"
                      style={{ stroke: color, strokeWidth: 1.6, strokeOpacity: 0 }}
                    />
                  )}
                </g>
              ))}
            </svg>
          ) : null}

          {/* The product's mark. */}
          <div
            className="absolute top-1/2 left-1/2 grid aspect-square w-[17%] -translate-x-1/2 -translate-y-1/2 place-items-center rounded-[28%] border border-border"
            style={{ backgroundColor: color, boxShadow: `0 0 0 8px color-mix(in oklab, ${color} 10%, transparent), 0 12px 40px -12px color-mix(in oklab, ${color} 60%, transparent)` }}
          >
            <svg viewBox="0 0 32 32" className="w-[56%]" fill="none" strokeWidth={2.4} strokeLinecap="round" style={{ stroke: "var(--background)" }}>
              <path d="M4 12c3-3 5-3 8 0s5 3 8 0 5-3 8 0" />
              <path d="M4 19c3-3 5-3 8 0s5 3 8 0 5-3 8 0" opacity={0.7} />
              <path d="M4 26c3-3 5-3 8 0s5 3 8 0 5-3 8 0" opacity={0.4} />
            </svg>
          </div>

          {badges.map((badge, j) => (
            <span
              key={badge.name}
              ref={(node) => {
                tiles.current[j] = node
              }}
              onPointerEnter={() => setHovered(j)}
              onPointerLeave={() => setHovered((h) => (h === j ? null : h))}
              className="absolute top-1/2 left-1/2 flex items-center gap-2 rounded-full border bg-card py-1 pr-1 pl-1 text-xs font-medium whitespace-nowrap shadow-[0_1px_0_var(--border)] transition-colors duration-200 will-change-transform motion-reduce:transition-none sm:pr-3"
              style={{ transform: "translate(-50%, -50%)", borderColor: hovered === j ? color : "var(--border)" }}
            >
              <span className={cn("grid size-7 place-items-center border border-border bg-muted font-mono text-[0.65rem] font-semibold text-foreground", SHAPES[j % SHAPES.length])}>
                {MONOGRAM[badge.name]}
              </span>
              <span className="hidden sm:inline">{badge.name}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}
