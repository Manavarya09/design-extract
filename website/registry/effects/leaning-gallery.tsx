"use client"

// designlang effects: Leaning gallery.
// Written for the library; no third-party code.
// A row of tall picture cards that scrolls sideways. Drag or flick it and it
// keeps going, slowing under friction; a trackpad, a wheel held sideways and
// the arrow keys work too. While it moves the cards lean and stretch a
// little in proportion to the speed and ease back as it slows, and each
// picture slides inside its frame. A thin line and a count show how far
// along the row is. With reduced motion it is an ordinary scrolling row.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, useFrame, useReducedMotion } from "./lib/fx"

export type LeaningGalleryItem = {
  /** Name of the card, shown under the picture. */
  title: string
  /** A short second line: a place, a year. */
  note?: string
  /** The picture. Without one a small drawn scene in the theme's colours is used. */
  picture?: React.ReactNode
  /** Where the card leads. With one the card is a link. */
  href?: string
}

export type LeaningGalleryProps = {
  /** The cards, in order. */
  items?: LeaningGalleryItem[]
  /** Width of a card in pixels. Narrower on a small screen. */
  cardWidth?: number
  /** Space between cards, in pixels. */
  gap?: number
  /** Lean of the cards, in degrees, at a speed of 1000 pixels a second. */
  skew?: number
  /** Extra width of a card at that speed. 0.06 is six per cent. */
  stretch?: number
  /** How much speed is kept from one frame to the next after a flick. Nearer 1 glides further. */
  friction?: number
  /** How far each picture slides inside its frame as it crosses the row, in pixels. */
  parallax?: number
  /** Glide back and forth by itself until someone touches it. */
  autoplay?: boolean
  /** Name of the row for screen readers. */
  label?: string
  className?: string
}

const P = "var(--primary)"
const R = "var(--ring)"
const B = "var(--background)"
const F = "var(--foreground)"
const mix = (a: string, pct: number, b = "transparent") => `color-mix(in oklab, ${a} ${pct}%, ${b})`

// A "photograph" drawn in code: one of eight small scenes in the theme's two
// accents, with film grain over it. `swap` trades the accents round.
function Plate({ kind = 0, swap = false, className = "" }: { kind?: number; swap?: boolean; className?: string }) {
  const id = React.useId().replace(/[^a-zA-Z0-9]/g, "")
  const a = swap ? R : P
  const b = swap ? P : R
  const k = ((kind % 8) + 8) % 8
  const lit = mix(b, 90, F)
  const paint = (color: string) => ({ fill: color })
  let scene: React.ReactNode = null
  if (k === 0)
    scene = (
      <>
        <circle cx="205" cy="150" r="130" fill={`url(#${id}g)`} />
        <circle cx="205" cy="150" r="42" style={paint(lit)} />
        <path d="M0 270C60 230 120 250 170 280S260 300 300 250V400H0Z" style={paint(mix(a, 62, B))} />
        <path d="M0 320C70 280 150 330 210 310S280 290 300 310V400H0Z" style={paint(mix(a, 40, B))} />
        <path d="M0 365C80 340 160 380 300 345V400H0Z" style={paint(mix(a, 20, B))} />
      </>
    )
  else if (k === 1)
    scene = (
      <>
        <rect width="300" height="400" fill={`url(#${id}d)`} opacity="0.6" />
        {[mix(a, 48, B), mix(a, 88, B), mix(b, 55, a), lit].map((color, i) => {
          const w = 224 - i * 54
          return <path key={i} d={`M${150 - w / 2} 400V${150 + i * 38 + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V400Z`} style={paint(color)} />
        })}
        <path d="M0 372H300V400H0Z" style={paint(mix(a, 16, B))} opacity="0.7" />
      </>
    )
  else if (k === 2)
    scene = (
      <>
        <rect width="300" height="400" fill={`url(#${id}d)`} />
        <circle cx="150" cy="205" r="170" fill={`url(#${id}g)`} opacity="0.55" />
        <circle cx="150" cy="205" r="92" fill={`url(#${id}o)`} />
        <ellipse cx="150" cy="205" rx="142" ry="34" fill="none" strokeWidth="1.5" style={{ stroke: lit }} transform="rotate(-18 150 205)" />
        <circle cx="266" cy="150" r="7" style={paint(lit)} />
      </>
    )
  else if (k === 3)
    scene = (
      <>
        {[mix(a, 85, B), mix(b, 70, a), mix(a, 45, B), lit, mix(a, 65, B), mix(b, 45, a)].map((color, i) => {
          const x = i * 50
          return <path key={i} d={`M${x} 0C${x + 44} 130 ${x - 44} 270 ${x} 400H${x + 51}C${x + 7} 270 ${x + 95} 130 ${x + 51} 0Z`} style={paint(color)} />
        })}
        <rect width="300" height="400" fill={`url(#${id}d)`} opacity="0.35" />
      </>
    )
  else if (k === 4)
    scene = (
      <>
        <rect width="300" height="400" fill={`url(#${id}d)`} opacity="0.7" />
        <circle cx="232" cy="92" r="110" fill={`url(#${id}g)`} opacity="0.8" />
        {[0, 1, 2, 3, 4].map((i) => (
          <g key={i}>
            <rect x={48 + i * 24} y={344 - i * 58} width={196 - i * 30} height="58" style={paint(mix(a, 34 + i * 14, B))} />
            <rect x={48 + i * 24} y={344 - i * 58} width={196 - i * 30} height="5" style={paint(lit)} opacity={0.35 + i * 0.16} />
          </g>
        ))}
      </>
    )
  else if (k === 5)
    scene = (
      <>
        <circle cx="150" cy="236" r="180" fill={`url(#${id}g)`} opacity="0.6" />
        {[150, 118, 86, 54].map((r, i) => (
          <circle key={r} cx="150" cy="236" r={r} fill="none" strokeWidth="15" style={{ stroke: i % 2 ? mix(a, 80, B) : mix(b, 80 - i * 8, a) }} />
        ))}
        <circle cx="150" cy="236" r="26" style={paint(lit)} />
        <rect y="240" width="300" height="160" style={paint(mix(a, 22, B))} />
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={70 + i * 16} y={262 + i * 26} width={160 - i * 32} height="4" rx="2" style={paint(lit)} opacity={0.75 - i * 0.16} />
        ))}
      </>
    )
  else if (k === 6)
    scene = (
      <>
        <circle cx="222" cy="98" r="90" fill={`url(#${id}g)`} opacity="0.5" />
        <path d="M210 62a38 38 0 1 0 34 58 30 30 0 1 1-34-58Z" style={paint(lit)} />
        <path d="M-20 400 92 188 204 400Z" style={paint(mix(a, 62, B))} />
        <path d="M92 188 204 400H128Z" style={paint(mix(a, 44, B))} />
        <path d="M108 400 218 246 330 400Z" style={paint(mix(a, 34, B))} />
        <path d="M-40 400 44 306 140 400Z" style={paint(mix(a, 18, B))} />
      </>
    )
  else
    scene = (
      <>
        <circle cx="96" cy="84" r="100" fill={`url(#${id}g)`} opacity="0.8" />
        <circle cx="96" cy="84" r="30" style={paint(lit)} />
        {[0, 1, 2, 3, 4, 5, 6].map((i) => {
          const y = 120 + i * 44
          return <path key={i} d={`M0 ${y}C75 ${y - 30} 75 ${y + 30} 150 ${y}S225 ${y - 30} 300 ${y}V400H0Z`} style={paint(i < 3 ? mix(b, 78 - i * 22, a) : mix(a, 96 - (i - 3) * 22, B))} />
        })}
      </>
    )
  return (
    <svg viewBox="0 0 300 400" preserveAspectRatio="xMidYMid slice" aria-hidden="true" className={`block h-full w-full ${className}`}>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0.25" y2="1">
          <stop offset="0" style={{ stopColor: mix(a, 30, B) }} />
          <stop offset="0.55" style={{ stopColor: mix(a, 78, B) }} />
          <stop offset="1" style={{ stopColor: mix(b, 70, a) }} />
        </linearGradient>
        <radialGradient id={`${id}g`}>
          <stop offset="0" style={{ stopColor: lit }} />
          <stop offset="0.4" style={{ stopColor: mix(b, 60, a), stopOpacity: 0.7 }} />
          <stop offset="1" style={{ stopColor: b, stopOpacity: 0 }} />
        </radialGradient>
        <radialGradient id={`${id}o`} cx="0.34" cy="0.28" r="0.85">
          <stop offset="0" style={{ stopColor: lit }} />
          <stop offset="0.5" style={{ stopColor: a }} />
          <stop offset="1" style={{ stopColor: mix(a, 25, B) }} />
        </radialGradient>
        <linearGradient id={`${id}d`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" style={{ stopColor: mix(a, 55, B) }} />
          <stop offset="1" style={{ stopColor: mix(a, 12, B) }} />
        </linearGradient>
        <filter id={`${id}n`} x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={k + 3} result="n" />
          <feColorMatrix in="n" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1.4 0 0 0 -0.45" result="m" />
          <feFlood style={{ floodColor: F }} />
          <feComposite operator="in" in2="m" />
        </filter>
      </defs>
      <rect width="300" height="400" fill={`url(#${id}s)`} />
      {scene}
      <rect width="300" height="400" filter={`url(#${id}n)`} opacity="0.2" />
    </svg>
  )
}

const DEFAULT_ITEMS: LeaningGalleryItem[] = [
  { title: "Saltmarsh Library", note: "Norfolk, 2025" },
  { title: "Orbit Coffee", note: "Leeds, 2024" },
  { title: "Hollin Ridge", note: "Cumbria, 2024" },
  { title: "Night Ferry", note: "Oban, 2023" },
  { title: "Pale Fire Records", note: "Glasgow, 2023" },
  { title: "Stack House", note: "Sheffield, 2022" },
  { title: "Low Sun Bakery", note: "Margate, 2022" },
  { title: "Ribbon Works", note: "Derby, 2021" },
]
const ORDER = [1, 2, 6, 7, 5, 4, 0, 3]

const two = (n: number) => String(n).padStart(2, "0")

export function LeaningGallery({
  items = DEFAULT_ITEMS,
  cardWidth = 280,
  gap = 24,
  skew = 5,
  stretch = 0.06,
  friction = 0.94,
  parallax = 40,
  autoplay = false,
  label = "Selected work",
  className,
}: LeaningGalleryProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const row = React.useRef<HTMLUListElement>(null)
  const bar = React.useRef<HTMLDivElement>(null)
  const count = React.useRef<HTMLSpanElement>(null)
  const reduced = useReducedMotion()
  const total = items.length
  const state = React.useRef({
    pos: 0,
    last: 0,
    speed: 0,
    lean: 0,
    glide: null as number | null,
    drag: null as null | { id: number; x: number; from: number; moved: boolean; at: number; lastX: number },
    dragged: false,
    touched: false,
    idle: 0.2,
    way: 1,
  })

  // The line and the count follow the row, however it was moved.
  const mark = React.useCallback(() => {
    const el = row.current
    if (!el) return
    const max = Math.max(1, el.scrollWidth - el.clientWidth)
    const along = clamp(el.scrollLeft / max)
    if (bar.current) bar.current.style.transform = `scaleX(${(0.06 + along * 0.94).toFixed(4)})`
    if (count.current) count.current.textContent = `${two(Math.round(along * (total - 1)) + 1)} / ${two(total)}`
  }, [total])

  React.useEffect(() => {
    const el = row.current
    if (!el) return
    mark()
    el.addEventListener("scroll", mark, { passive: true })
    window.addEventListener("resize", mark)
    return () => {
      el.removeEventListener("scroll", mark)
      window.removeEventListener("resize", mark)
    }
  }, [mark])

  // With reduced motion nothing leans, stretches or slides.
  React.useEffect(() => {
    const el = row.current
    if (!el || !reduced) return
    for (const card of Array.from(el.querySelectorAll<HTMLElement>("[data-card], [data-picture]"))) card.style.transform = ""
  }, [reduced])

  useFrame(
    root,
    (_, delta) => {
      const el = row.current
      if (!el || delta <= 0) return
      const s = state.current
      const max = Math.max(0, el.scrollWidth - el.clientWidth)
      const driving = s.drag?.moved || s.glide !== null || Math.abs(s.speed) > 6
      if (s.drag?.moved) {
        // The pointer handler has already set the position.
      } else if (s.glide !== null) {
        s.pos += (s.glide - s.pos) * (1 - Math.exp(-delta * 7))
        if (Math.abs(s.glide - s.pos) < 0.5) {
          s.pos = s.glide
          s.glide = null
        }
      } else if (Math.abs(s.speed) > 6) {
        s.pos += s.speed * delta
        s.speed *= Math.pow(clamp(friction, 0.5, 0.995), delta * 60)
      } else {
        s.speed = 0
        s.pos = el.scrollLeft
        if (autoplay && !s.touched && max > 0) {
          s.idle -= delta
          if (s.idle <= 0) {
            if (s.pos > max - 40) s.way = -1
            else if (s.pos < 40) s.way = 1
            s.speed = s.way * Math.min(2200, max * 2.2)
            s.idle = 0.35
          }
        }
      }
      if ((s.pos <= 0 && s.speed < 0) || (s.pos >= max && s.speed > 0)) s.speed = 0
      s.pos = clamp(s.pos, 0, max)
      if (driving && Math.abs(el.scrollLeft - s.pos) > 0.3) el.scrollLeft = s.pos
      const now = driving ? s.pos : el.scrollLeft
      const moving = (now - s.last) / delta
      s.last = now
      s.lean += (moving - s.lean) * (1 - Math.exp(-delta * 9))
      if (Math.abs(s.lean) < 0.5) s.lean = 0

      const angle = clamp((-s.lean / 1000) * skew, -skew * 2.6, skew * 2.6)
      const view = el.clientWidth
      // Never so wide that a card reaches its neighbour.
      const first = el.firstElementChild as HTMLElement | null
      const spare = first && first.offsetWidth > 0 ? (gap * 0.7) / first.offsetWidth : stretch
      const wide = 1 + Math.min((Math.abs(s.lean) / 1000) * stretch, stretch * 2.6, spare)
      for (const li of Array.from(el.children) as HTMLElement[]) {
        const card = li.firstElementChild as HTMLElement | null
        if (!card) continue
        card.style.transform = s.lean ? `skewX(${angle.toFixed(3)}deg) scaleX(${wide.toFixed(4)})` : ""
        const picture = card.querySelector<HTMLElement>("[data-picture]")
        if (picture) {
          const from = (li.offsetLeft + li.offsetWidth / 2 - now - view / 2) / Math.max(view, 1)
          picture.style.transform = `translate3d(${(clamp(-from * 1.6, -1, 1) * parallax).toFixed(2)}px, 0, 0)`
        }
      }
    },
    !reduced
  )

  const cardAt = (index: number) => row.current?.children[index]?.firstElementChild as HTMLElement | null | undefined

  const onKeyDown = (event: React.KeyboardEvent<HTMLUListElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : event.key === "Home" ? -total : event.key === "End" ? total : 0
    const el = row.current
    if (!step || !el) return
    event.preventDefault()
    state.current.touched = true
    const cards = Array.from(el.children) as HTMLElement[]
    const here = cards.findIndex((li) => li.contains(document.activeElement))
    const index = clamp((here < 0 ? 0 : here) + step, 0, total - 1)
    const li = cards[index]
    if (reduced) {
      cardAt(index)?.focus()
      return
    }
    cardAt(index)?.focus({ preventScroll: true })
    state.current.speed = 0
    state.current.pos = el.scrollLeft
    state.current.glide = clamp(li.offsetLeft + li.offsetWidth / 2 - el.clientWidth / 2, 0, Math.max(0, el.scrollWidth - el.clientWidth))
  }

  const onPointerDown = (event: React.PointerEvent<HTMLUListElement>) => {
    const s = state.current
    s.touched = true
    if (reduced || event.button !== 0 || !row.current) return
    s.speed = 0
    s.glide = null
    s.dragged = false
    s.pos = row.current.scrollLeft
    s.drag = { id: event.pointerId, x: event.clientX, from: s.pos, moved: false, at: event.timeStamp, lastX: event.clientX }
  }
  const onPointerMove = (event: React.PointerEvent<HTMLUListElement>) => {
    const s = state.current
    const drag = s.drag
    const el = row.current
    if (!drag || !el || event.pointerId !== drag.id) return
    const dx = event.clientX - drag.x
    if (!drag.moved && Math.abs(dx) > 5) {
      drag.moved = true
      s.dragged = true
      el.setPointerCapture(drag.id)
      el.style.cursor = "grabbing"
    }
    if (!drag.moved) return
    s.pos = clamp(drag.from - dx, 0, Math.max(0, el.scrollWidth - el.clientWidth))
    const dt = Math.max(event.timeStamp - drag.at, 1) / 1000
    s.speed += (clamp(-(event.clientX - drag.lastX) / dt, -4500, 4500) - s.speed) * 0.5
    drag.at = event.timeStamp
    drag.lastX = event.clientX
  }
  const onPointerEnd = (event: React.PointerEvent<HTMLUListElement>) => {
    const s = state.current
    const drag = s.drag
    if (!drag || event.pointerId !== drag.id) return
    s.drag = null
    if (row.current) row.current.style.cursor = ""
    if (!drag.moved) s.speed = 0
    // A drag that had stopped before the finger lifted is not a flick.
    else if (event.timeStamp - drag.at > 90) s.speed = 0
  }

  return (
    <div ref={root} role="group" aria-roledescription="gallery" aria-label={label} className={cn("relative w-full min-w-0", className)}>
      <ul
        ref={row}
        role="list"
        onKeyDown={onKeyDown}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onWheel={() => {
          state.current.touched = true
          state.current.speed = 0
          state.current.glide = null
        }}
        onDragStart={(event) => event.preventDefault()}
        onClickCapture={(event) => {
          if (!state.current.dragged) return
          state.current.dragged = false
          event.preventDefault()
          event.stopPropagation()
        }}
        className={cn(
          "relative m-0 flex list-none touch-pan-y overflow-x-auto overflow-y-hidden px-6 py-8 select-none sm:px-10",
          !reduced && "cursor-grab [scrollbar-width:none]"
        )}
        style={{ gap }}
      >
        {items.map((item, i) => {
          const Card = item.href ? "a" : "div"
          return (
            <li key={i} className="shrink-0" style={{ width: `min(${cardWidth}px, 74vw)` }}>
              <Card
                data-card=""
                href={item.href}
                tabIndex={item.href ? undefined : 0}
                draggable={false}
                aria-label={item.href ? undefined : `${item.title}${item.note ? `, ${item.note}` : ""}, ${i + 1} of ${total}`}
                className="block origin-center rounded-card will-change-transform focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
              >
                <span className="relative block aspect-[3/4] overflow-hidden rounded-card border border-border bg-card shadow-[0_2rem_3.5rem_-2rem_color-mix(in_oklab,var(--primary)_80%,transparent)]">
                  <span data-picture="" className="absolute inset-y-0 block will-change-transform" style={{ left: -parallax, right: -parallax }}>
                    {item.picture ?? <Plate kind={ORDER[i % ORDER.length]} swap={i % 3 === 1} />}
                  </span>
                </span>
                <span className="mt-3 flex items-baseline gap-3 text-sm">
                  <span className="text-muted-foreground tabular-nums">{two(i + 1)}</span>
                  <span className="min-w-0 flex-1 truncate font-medium text-foreground">{item.title}</span>
                  {item.note ? <span className="shrink-0 text-muted-foreground">{item.note}</span> : null}
                </span>
              </Card>
            </li>
          )
        })}
      </ul>
      <div className="flex items-center gap-4 px-6 sm:px-10">
        <div className="relative h-px flex-1 bg-input">
          <div
            ref={bar}
            aria-hidden="true"
            className="absolute -inset-y-px left-0 w-full origin-left rounded-full"
            style={{
              transform: "scaleX(0.06)",
              background: "linear-gradient(90deg, var(--primary), var(--ring))",
              boxShadow: "0 0 0.75rem color-mix(in oklab, var(--ring) 60%, transparent)",
            }}
          />
        </div>
        <p aria-hidden="true" className="text-sm text-muted-foreground tabular-nums">
          <span ref={count}>
            {two(1)} / {two(total)}
          </span>
        </p>
      </div>
    </div>
  )
}
