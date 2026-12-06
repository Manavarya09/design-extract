"use client"

// designlang effects: Sideways gallery.
// Written for the library; no third-party code.
// A pinned section: scrolling down moves a row of large panels sideways,
// with a progress line, panel numbers and a small drift between each
// picture and its caption. It follows whatever scrolls it, a box or the
// window. With reduced motion it is an ordinary row you scroll sideways.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type SidewaysPanel = {
  title: string
  /** A short line under the title. */
  caption?: string
  /** The picture. Left out, one is drawn in the theme's colours. */
  image?: React.ReactNode
}

export type SidewaysGalleryProps = {
  /** The panels, in order. */
  panels?: SidewaysPanel[]
  /** Width of a panel in pixels. Never wider than 84% of the gallery. */
  panelWidth?: number
  /** Space between panels, in pixels. */
  gap?: number
  /** Pixels a picture drifts against its caption while its panel crosses the view. */
  parallax?: number
  /** Seconds the row takes to catch up with the scrolling. 0 follows it exactly. */
  smoothing?: number
  /** "soft" eases the row away from the first panel and into the last. */
  ease?: "none" | "soft"
  /** Colour the progress line starts with; it ends in the second accent. */
  color?: string
  /** The name of the gallery for screen readers. */
  label?: string
  className?: string
  /** A heading shown above the row while it is pinned. */
  children?: React.ReactNode
}

const DEFAULT_PANELS: SidewaysPanel[] = [
  { title: "Saltmarsh Ferry", caption: "A timetable people can read from the quay" },
  { title: "Orchard Radio", caption: "A station site that starts playing in one tap" },
  { title: "Field Notes Press", caption: "Forty pocket guides, one grid" },
  { title: "Lantern Hotel", caption: "Signs for a building with nine staircases" },
  { title: "Tidewater Bank", caption: "Opening an account in four screens" },
]

const mix = (a: string, share: number, b: string) => `color-mix(in oklab, ${a} ${share}%, ${b})`
const blend = (a: string, share: number, b: string) => `color-mix(in oklch, ${a} ${share}%, ${b})`
const A = "var(--primary)"
const B = "var(--ring)"
const PAGE = "var(--background)"
const INK = "var(--foreground)"

// A picture drawn in the theme's colours, with a little grain: five scenes,
// picked by number.
function Drawn({ kind }: { kind: number }) {
  const id = React.useId().replace(/[^a-zA-Z0-9_-]/g, "")
  const scene = ((kind % 5) + 5) % 5
  const u = (name: string) => `url(#${id}-${name})`
  return (
    <svg viewBox="0 0 400 500" preserveAspectRatio="xMidYMid slice" className="block size-full" aria-hidden="true">
      <defs>
        <filter id={`${id}-soft`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="30" />
        </filter>
        <filter id={`${id}-grain`}>
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 0.55 0" />
        </filter>
        <linearGradient id={`${id}-down`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: scene === 2 ? mix(B, 80, PAGE) : mix(A, 80, PAGE) }} />
          <stop offset="0.6" style={{ stopColor: scene === 2 ? blend(B, 60, A) : blend(A, 55, B) }} />
          <stop offset="1" style={{ stopColor: scene === 2 ? mix(A, 70, PAGE) : mix(B, 85, PAGE) }} />
        </linearGradient>
        <linearGradient id={`${id}-band`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: A }} />
          <stop offset="1" style={{ stopColor: blend(A, 45, B) }} />
        </linearGradient>
        <linearGradient id={`${id}-band2`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: B }} />
          <stop offset="1" style={{ stopColor: blend(B, 50, A) }} />
        </linearGradient>
        <radialGradient id={`${id}-ball`} cx="0.36" cy="0.3" r="0.8">
          <stop offset="0" style={{ stopColor: B }} />
          <stop offset="0.55" style={{ stopColor: blend(B, 40, A) }} />
          <stop offset="1" style={{ stopColor: mix(A, 55, PAGE) }} />
        </radialGradient>
        <radialGradient id={`${id}-room`} cx="0.3" cy="0.25" r="0.9">
          <stop offset="0" style={{ stopColor: mix(A, 62, PAGE) }} />
          <stop offset="1" style={{ stopColor: mix(A, 16, PAGE) }} />
        </radialGradient>
      </defs>

      {scene === 0 ? (
        <>
          <rect width="400" height="500" fill={u("down")} />
          <circle cx="270" cy="190" r="110" style={{ fill: B }} opacity="0.45" filter={u("soft")} />
          <circle cx="270" cy="190" r="56" style={{ fill: B }} />
          <path d="M0 330C80 290 150 300 220 330S340 370 400 320V500H0Z" style={{ fill: mix(A, 72, PAGE) }} />
          <path d="M0 390C100 350 180 400 260 380S360 350 400 380V500H0Z" style={{ fill: mix(A, 46, PAGE) }} />
          <path d="M0 450C120 420 240 470 400 430V500H0Z" style={{ fill: mix(A, 22, PAGE) }} />
        </>
      ) : scene === 1 ? (
        <>
          <rect width="400" height="500" fill={u("room")} />
          <ellipse cx="200" cy="412" rx="130" ry="20" style={{ fill: PAGE }} opacity="0.55" filter={u("soft")} />
          <circle cx="200" cy="250" r="122" fill={u("ball")} />
          <ellipse cx="200" cy="262" rx="186" ry="40" fill="none" style={{ stroke: B }} strokeWidth="3" transform="rotate(-12 200 262)" />
          <circle cx="322" cy="112" r="14" style={{ fill: mix(B, 70, PAGE) }} />
        </>
      ) : scene === 2 ? (
        <>
          <rect width="400" height="500" fill={u("down")} />
          <circle cx="292" cy="150" r="52" style={{ fill: mix(A, 75, PAGE) }} />
          {[30, 150, 270].map((x, i) => (
            <g key={x}>
              <path d={`M${x} 500V${300 - i * 30}a50 50 0 0 1 100 0V500Z`} style={{ fill: mix(A, 82 - i * 12, PAGE) }} />
              <path d={`M${x + 22} 500V${312 - i * 30}a28 28 0 0 1 56 0V500Z`} style={{ fill: mix(A, 30, PAGE) }} />
            </g>
          ))}
          <rect y="462" width="400" height="38" style={{ fill: mix(A, 40, PAGE) }} />
        </>
      ) : scene === 3 ? (
        <>
          <rect width="400" height="500" style={{ fill: mix(A, 30, PAGE) }} />
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const x = i * 92 - 40
            return <polygon key={i} points={`${x},0 ${x + 92},0 ${x - 48},500 ${x - 140},500`} fill={u(i % 2 ? "band2" : "band")} opacity={i % 2 ? 0.92 : 1} />
          })}
          <circle cx="250" cy="210" r="78" style={{ fill: PAGE }} opacity="0.9" />
          <circle cx="250" cy="210" r="30" style={{ fill: B }} />
        </>
      ) : (
        <>
          <rect width="400" height="500" style={{ fill: mix(A, 24, PAGE) }} />
          <g filter={u("soft")}>
            <circle cx="120" cy="150" r="120" style={{ fill: A }} />
            <circle cx="300" cy="310" r="140" style={{ fill: B }} opacity="0.85" />
            <circle cx="150" cy="420" r="100" style={{ fill: blend(A, 50, B) }} />
          </g>
          {[60, 100, 140, 180].map((r) => (
            <circle key={r} cx="200" cy="250" r={r} fill="none" style={{ stroke: INK }} strokeWidth="1.2" opacity="0.3" />
          ))}
        </>
      )}
      <rect width="400" height="500" filter={u("grain")} opacity="0.4" style={{ mixBlendMode: "overlay" }} />
    </svg>
  )
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

const soften = (p: number) => p + (p * p * (3 - 2 * p) - p) * 0.75

export function SidewaysGallery({
  panels = DEFAULT_PANELS,
  panelWidth = 520,
  gap = 28,
  parallax = 40,
  smoothing = 0.12,
  ease = "none",
  color = "var(--primary)",
  label = "Selected work",
  className,
  children,
}: SidewaysGalleryProps) {
  const root = React.useRef<HTMLElement>(null)
  const view = React.useRef<HTMLDivElement>(null)
  const track = React.useRef<HTMLDivElement>(null)
  const bar = React.useRef<HTMLSpanElement>(null)
  const count = React.useRef<HTMLSpanElement>(null)
  const cells = React.useRef<(HTMLElement | null)[]>([])
  const reduced = useReducedMotion()
  // Pinned only once the page is live and motion is welcome; before that,
  // and on the server, it is the plain row.
  const [live, setLive] = React.useState(false)
  const [box, setBox] = React.useState({ height: 0, travel: 0 })
  const now = React.useRef({ at: -1, shown: -1 })
  const pinned = live && !reduced && box.height > 0

  React.useEffect(() => setLive(true), [])

  // The height of what scrolls us, and how far the row has to travel.
  React.useEffect(() => {
    const el = root.current
    if (!el || !live || reduced) return
    const scroller = scrollParent(el)
    const measure = () => {
      const height = scroller ? scroller.clientHeight : window.innerHeight
      const travel = track.current && view.current ? Math.max(0, track.current.scrollWidth - view.current.clientWidth) : 0
      setBox((was) => (was.height === height && was.travel === travel ? was : { height, travel }))
    }
    measure()
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure)
    if (watch) {
      watch.observe(el)
      if (scroller) watch.observe(scroller)
      if (track.current) watch.observe(track.current)
    }
    window.addEventListener("resize", measure)
    return () => {
      watch?.disconnect()
      window.removeEventListener("resize", measure)
    }
  }, [live, reduced, panels.length, panelWidth, gap, pinned])

  // Back to the plain row: undo what the frame loop set.
  React.useEffect(() => {
    if (pinned) return
    now.current.at = -1
    if (track.current) track.current.style.transform = ""
    for (const cell of cells.current) {
      const picture = cell?.querySelector<HTMLElement>("[data-drift]")
      const words = cell?.querySelector<HTMLElement>("[data-words]")
      if (picture) picture.style.transform = ""
      if (words) words.style.transform = ""
    }
  }, [pinned])

  useFrame(
    root,
    (_, delta) => {
      const el = root.current
      const row = track.current
      const frame = view.current
      if (!el || !row || !frame) return
      const scroller = scrollParent(el)
      const top = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0
      const raw = box.travel > 0 ? clamp((top - el.getBoundingClientRect().top) / box.travel) : 0
      const s = now.current
      s.at = s.at < 0 || smoothing <= 0 ? raw : s.at + (raw - s.at) * (1 - Math.exp(-delta / smoothing))
      const p = ease === "soft" ? soften(s.at) : s.at
      const x = -p * box.travel
      row.style.transform = `translate3d(${x.toFixed(2)}px,0,0)`
      const wide = frame.clientWidth
      let nearest = 0
      let least = Infinity
      cells.current.forEach((cell, i) => {
        if (!cell) return
        const off = (cell.offsetLeft + cell.offsetWidth / 2 + x - wide / 2) / wide
        if (Math.abs(off) < least) {
          least = Math.abs(off)
          nearest = i
        }
        const shift = clamp(off, -1, 1) * parallax
        const picture = cell.querySelector<HTMLElement>("[data-drift]")
        const words = cell.querySelector<HTMLElement>("[data-words]")
        if (picture) picture.style.transform = `translate3d(${(-shift).toFixed(2)}px,0,0)`
        if (words) words.style.transform = `translate3d(${(shift * 0.6).toFixed(2)}px,0,0)`
      })
      if (bar.current) bar.current.style.transform = `scaleX(${p.toFixed(4)})`
      if (count.current && s.shown !== nearest) {
        s.shown = nearest
        count.current.textContent = String(nearest + 1).padStart(2, "0")
      }
    },
    pinned
  )

  // Focusing a panel scrolls to the place where that panel is in the middle.
  const reveal = (index: number) => {
    const el = root.current
    const cell = cells.current[index]
    const frame = view.current
    if (!pinned || !el || !cell || !frame || box.travel <= 0) return
    frame.scrollLeft = 0
    const wanted = clamp((cell.offsetLeft + cell.offsetWidth / 2 - frame.clientWidth / 2) / box.travel)
    let low = 0
    let high = 1
    if (ease === "soft") {
      for (let i = 0; i < 20; i++) {
        const mid = (low + high) / 2
        if (soften(mid) < wanted) low = mid
        else high = mid
      }
    }
    const share = ease === "soft" ? (low + high) / 2 : wanted
    const scroller = scrollParent(el)
    const from = scroller ? scroller.getBoundingClientRect().top + scroller.clientTop : 0
    const start = el.getBoundingClientRect().top - from + (scroller ? scroller.scrollTop : window.scrollY)
    const to = start + share * box.travel
    if (scroller) scroller.scrollTo({ top: to, behavior: "smooth" })
    else window.scrollTo({ top: to, behavior: "smooth" })
  }

  const total = String(panels.length).padStart(2, "0")

  return (
    <section
      ref={root}
      aria-label={label}
      className={cn("relative", className)}
      style={pinned ? { height: box.height + box.travel } : undefined}
    >
      <div
        ref={view}
        className={cn("@container flex flex-col", pinned ? "sticky top-0 overflow-clip" : "")}
        style={pinned ? { height: box.height } : undefined}
      >
        {children ? <div className="px-6 pt-6 sm:px-10">{children}</div> : null}
        <div
          ref={track}
          className={cn("flex items-stretch px-6 py-6 sm:px-10", pinned ? "min-h-0 w-max flex-1 will-change-transform" : "snap-x overflow-x-auto")}
          style={{ gap }}
        >
          {panels.map((panel, i) => (
            <article
              key={i}
              ref={(el) => {
                cells.current[i] = el
              }}
              tabIndex={0}
              role="group"
              aria-label={`${i + 1} of ${panels.length}: ${panel.title}`}
              onFocus={() => reveal(i)}
              className={cn("flex shrink-0 snap-center flex-col rounded-card focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring", pinned ? "" : "h-[26rem]")}
              style={{ width: `min(${panelWidth}px, 84cqw)` }}
            >
              <div
                className="relative min-h-0 flex-1 overflow-hidden rounded-card"
                style={{ boxShadow: `0 24px 60px -28px color-mix(in oklab, ${color} 60%, transparent), 0 0 0 1px color-mix(in oklab, var(--foreground) 10%, transparent)` }}
              >
                <div data-drift className="absolute inset-y-0 will-change-transform [&>*]:size-full [&>img]:object-cover" style={{ left: -parallax, right: -parallax }}>
                  {panel.image ?? <Drawn kind={i} />}
                </div>
                <span aria-hidden="true" className="absolute bottom-3 left-5 font-pack-display text-[clamp(3rem,9cqw,5.5rem)] leading-none tracking-display text-foreground tabular-nums" style={{ textShadow: "0 2px 22px color-mix(in oklab, var(--background) 75%, transparent)" }}>
                  {String(i + 1).padStart(2, "0")}
                </span>
              </div>
              <div data-words className="flex items-baseline justify-between gap-6 pt-4 will-change-transform">
                <h3 className="font-pack-heading text-lg">{panel.title}</h3>
                {panel.caption ? <p className="max-w-[30ch] text-right text-sm text-muted-foreground">{panel.caption}</p> : null}
              </div>
            </article>
          ))}
        </div>
        <div aria-hidden="true" className={cn("items-center gap-4 px-6 pb-6 text-sm text-muted-foreground tabular-nums sm:px-10", pinned ? "flex" : "hidden")}>
          <span ref={count} className="text-foreground">01</span>
          <span className="relative h-px flex-1 bg-border">
            <span
              ref={bar}
              className="absolute inset-x-0 -top-px h-[3px] origin-left rounded-full will-change-transform"
              style={{ transform: "scaleX(0)", backgroundImage: `linear-gradient(90deg, ${color}, var(--ring))`, boxShadow: `0 0 12px color-mix(in oklab, var(--ring) 60%, transparent)` }}
            />
          </span>
          <span>{total}</span>
        </div>
      </div>
    </section>
  )
}
