"use client"

// designlang effects: Perspective marquee.
// Written for the library; no third-party code.
// A "Trusted by teams at" line over two or three rows of customer wordmarks
// that run in opposite directions on a plane tilted back in perspective,
// fading out at the edges. The row under the pointer slows (or stops), and
// the mark under it lifts and takes the accent. The wordmarks are set type
// with small drawn marks, never real logos. Screen readers get one plain
// list of the names; the moving rows, which repeat them, are hidden. With
// reduced motion the rows stand still.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

type Glyph = "ring" | "bars" | "triangle" | "square" | "arc" | "dots" | "leaf" | "chevrons" | "wave" | "diamond" | "grid" | "orbit"

export type Wordmark = { name: string; glyph: Glyph; style: string }

export type PerspectiveMarqueeProps = {
  /** The companies, in order. */
  marks?: Wordmark[]
  /** How far the plane leans back, in degrees. */
  tilt?: number
  /** Speed of the rows, in pixels a second. */
  speed?: number
  /** Rows of wordmarks, 2 or 3. */
  rows?: number
  /** Width of the fade at each side, in percent of the width. */
  fade?: number
  /** Stop the row under the pointer instead of only slowing it. */
  pauseOnHover?: boolean
  heading?: string
  note?: string
  className?: string
}

export const TIDELINE_CUSTOMERS: Wordmark[] = [
  { name: "Halcyon", glyph: "ring", style: "font-semibold tracking-tight" },
  { name: "lumenledger", glyph: "bars", style: "font-medium lowercase tracking-tight" },
  { name: "Corvid", glyph: "triangle", style: "text-[0.78em] font-bold uppercase tracking-[0.2em]" },
  { name: "Parcelpoint", glyph: "square", style: "font-semibold italic tracking-tight" },
  { name: "Oxbow Labs", glyph: "arc", style: "font-normal tracking-tight" },
  { name: "kestrel", glyph: "dots", style: "font-bold lowercase tracking-tighter" },
  { name: "Fernhill", glyph: "leaf", style: "font-serif font-medium" },
  { name: "Moraine", glyph: "chevrons", style: "text-[0.72em] font-medium uppercase tracking-[0.32em]" },
  { name: "Brightwater", glyph: "wave", style: "font-semibold tracking-tight" },
  { name: "Sable & Co", glyph: "diamond", style: "font-serif italic" },
  { name: "Tessellate", glyph: "grid", style: "font-medium tracking-tight" },
  { name: "Orbitform", glyph: "orbit", style: "font-bold tracking-tight" },
]

// Small geometric marks, drawn. Filled parts set no stroke and stroked parts
// set no fill, so the colour on the svg reaches both.
function Mark({ glyph }: { glyph: Glyph }) {
  const line = { fill: "none", strokeWidth: 2.2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  const body = (() => {
    switch (glyph) {
      case "ring":
        return (
          <>
            <circle cx="12" cy="12" r="8" {...line} />
            <circle cx="12" cy="12" r="3" stroke="none" />
          </>
        )
      case "bars":
        return (
          <>
            <rect x="3" y="5" width="18" height="4" rx="2" stroke="none" />
            <rect x="3" y="15" width="11" height="4" rx="2" stroke="none" />
          </>
        )
      case "triangle":
        return <path d="M12 3 21.5 20h-19L12 3Z" stroke="none" />
      case "square":
        return (
          <>
            <rect x="3" y="3" width="18" height="18" rx="4" {...line} />
            <rect x="8.5" y="8.5" width="7" height="7" rx="1.5" stroke="none" />
          </>
        )
      case "arc":
        return <path d="M3.5 18a8.5 8.5 0 0 1 17 0" {...line} strokeWidth={3} />
      case "dots":
        return (
          <>
            <circle cx="6" cy="12" r="2.6" stroke="none" />
            <circle cx="12" cy="7" r="2.6" stroke="none" />
            <circle cx="18" cy="12" r="2.6" stroke="none" />
          </>
        )
      case "leaf":
        return <path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16Z" stroke="none" />
      case "chevrons":
        return <path d="M4 7l5 5-5 5M12 7l5 5-5 5" {...line} />
      case "wave":
        return <path d="M2.5 14c3-5 6-5 9.5 0s6.5 5 9.5 0" {...line} strokeWidth={2.6} />
      case "diamond":
        return <path d="M12 2.5 21.5 12 12 21.5 2.5 12 12 2.5Z" stroke="none" />
      case "grid":
        return (
          <>
            <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" stroke="none" />
            <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" stroke="none" />
            <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" {...line} strokeWidth={1.6} />
            <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" {...line} strokeWidth={1.6} />
          </>
        )
      case "orbit":
        return (
          <>
            <ellipse cx="12" cy="12" rx="9.5" ry="4.5" transform="rotate(-25 12 12)" {...line} strokeWidth={1.8} />
            <circle cx="12" cy="12" r="3.4" stroke="none" />
          </>
        )
    }
  })()
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="size-[0.95em] shrink-0 fill-current stroke-current group-hover/mark:fill-primary group-hover/mark:stroke-primary"
    >
      {body}
    </svg>
  )
}

const ROW_SPEED = [1, 0.78, 1.18]
const COPIES = 3

export function PerspectiveMarquee({
  marks = TIDELINE_CUSTOMERS,
  tilt = 22,
  speed = 45,
  rows = 3,
  fade = 15,
  pauseOnHover = true,
  heading = "Trusted by teams at",
  note = "2,400 engineering teams run on-call with Tideline.",
  className,
}: PerspectiveMarqueeProps) {
  const stage = React.useRef<HTMLDivElement>(null)
  const rowEls = React.useRef<(HTMLDivElement | null)[]>([])
  const reduced = useReducedMotion()
  const n = clamp(Math.round(rows), 2, 3)
  const motion = React.useRef(
    Array.from({ length: 3 }, (_, i) => ({ x: i * 157, factor: 1, hovered: false }))
  )

  // Each row has every name, starting at a different place.
  const lines = React.useMemo(
    () =>
      Array.from({ length: n }, (_, r) => {
        const shift = Math.round((marks.length / n) * r)
        return [...marks.slice(shift), ...marks.slice(0, shift)]
      }),
    [marks, n]
  )

  useFrame(
    stage,
    (_, delta) => {
      for (let r = 0; r < n; r++) {
        const row = rowEls.current[r]
        const unit = row?.firstElementChild as HTMLElement | null
        const m = motion.current[r]
        if (!row || !unit || unit.offsetWidth <= 0) continue
        const target = m.hovered ? (pauseOnHover ? 0 : 0.2) : 1
        m.factor = lerp(m.factor, target, Math.min(1, delta * 4))
        const dir = r % 2 === 0 ? 1 : -1
        const width = unit.offsetWidth
        m.x += dir * speed * ROW_SPEED[r] * m.factor * delta
        const at = ((m.x % width) + width) % width
        row.style.transform = `translate3d(${(-at).toFixed(2)}px, 0, 0)`
      }
    },
    !reduced
  )

  React.useEffect(() => {
    if (!reduced) return
    for (const row of rowEls.current) if (row) row.style.transform = ""
  }, [reduced])

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const el = stage.current
    if (!el || reduced) return
    const box = el.getBoundingClientRect()
    el.style.setProperty("--fx-pm-x", `${event.clientX - box.left}px`)
    el.style.setProperty("--fx-pm-y", `${event.clientY - box.top}px`)
    el.style.setProperty("--fx-pm-o", "1")
  }

  const f = clamp(fade, 0, 45)
  const mask = `linear-gradient(to right, transparent, black ${f}%, black ${100 - f}%, transparent), linear-gradient(to bottom, transparent, black 14%, black 80%, transparent)`
  const angle = clamp(tilt, 0, 60)

  return (
    <section className={cn("relative overflow-hidden bg-background text-foreground", className)}>
      <div className="mx-auto max-w-6xl px-5 pt-16 text-center sm:px-8 sm:pt-24">
        <h2 className="text-sm font-medium text-muted-foreground">{heading}</h2>
        {note ? <p className="mx-auto mt-3 max-w-[40ch] text-lg font-pack-heading text-balance sm:text-xl">{note}</p> : null}
        <ul className="sr-only">
          {marks.map((m) => (
            <li key={m.name}>{m.name}</li>
          ))}
        </ul>
      </div>

      <div
        ref={stage}
        aria-hidden="true"
        onPointerMove={onPointerMove}
        onPointerLeave={() => stage.current?.style.setProperty("--fx-pm-o", "0")}
        className="relative mt-6 pb-16 sm:mt-8 sm:pb-24"
        style={{
          perspective: "900px",
          perspectiveOrigin: "50% 20%",
          maskImage: mask,
          WebkitMaskImage: mask,
          maskComposite: "intersect",
          WebkitMaskComposite: "source-in",
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            opacity: "var(--fx-pm-o, 0)",
            transition: reduced ? "none" : "opacity 500ms ease",
            background: "radial-gradient(360px circle at var(--fx-pm-x, 50%) var(--fx-pm-y, 50%), color-mix(in oklab, var(--primary) 9%, transparent), transparent 70%)",
          }}
        />
        <div
          className="relative mx-[-15%] py-6"
          style={{
            transform: `rotateX(${angle}deg) rotateZ(${(-angle * 0.18).toFixed(2)}deg)`,
            transformOrigin: "50% 50%",
            transformStyle: "preserve-3d",
          }}
        >
          <div className="flex flex-col gap-7 sm:gap-10">
            {lines.map((line, r) => (
              <div
                key={r}
                className="overflow-visible border-y border-border py-5 sm:py-7"
                onPointerEnter={() => {
                  motion.current[r].hovered = true
                }}
                onPointerLeave={() => {
                  motion.current[r].hovered = false
                }}
              >
                <div
                  ref={(el) => {
                    rowEls.current[r] = el
                  }}
                  className="flex w-max will-change-transform"
                >
                  {Array.from({ length: COPIES }, (_, c) => (
                    <div key={c} className="flex shrink-0 items-center gap-x-12 pr-12 text-xl sm:gap-x-16 sm:pr-16 sm:text-[1.75rem]">
                      {line.map((m) => (
                        <span
                          key={m.name}
                          className="group/mark inline-flex items-center gap-2.5 whitespace-nowrap text-muted-foreground select-none hover:-translate-y-1.5 hover:scale-105 hover:text-foreground transition-[translate,scale,color] duration-300 ease-out motion-reduce:transition-none"
                        >
                          <Mark glyph={m.glyph} />
                          <span className={m.style}>{m.name}</span>
                        </span>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
