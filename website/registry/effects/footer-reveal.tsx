"use client"

// designlang effects: Footer reveal.
// Written for the library; no third-party code.
// The page's last section slides up and away, and the footer is found
// already lying underneath it: it sticks to the bottom of whatever scrolls
// the page while the section, with rounded lower corners and a soft glow,
// lifts off it. The footer's content rises a little as it is uncovered, and
// a giant wordmark runs across its foot, faster and in the direction of the
// scrolling. With reduced motion it is an ordinary footer below the content.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, useFrame, useReducedMotion } from "./lib/fx"

export type FooterRevealProps = {
  /** Height of the footer that is uncovered, in pixels. Never taller than the scrolling area. */
  revealHeight?: number
  /** How far the footer's content rises while it is uncovered, in pixels. */
  parallax?: number
  /** The word that runs across the foot of the footer. Empty leaves it out. */
  wordmark?: string
  /** Speed of the wordmark when nothing is scrolling, in pixels a second. */
  speed?: number
  /** How much of the scrolling speed is added to the wordmark. 0 ignores scrolling. */
  influence?: number
  /** Radius of the page's lower corners, in pixels. */
  radius?: number
  /** Colour of the glow under the page's lower edge. Any CSS colour. */
  glow?: string
  /** What the footer holds above the wordmark: links, an address, a button. */
  footer?: React.ReactNode
  className?: string
  /** The page: everything that slides away to uncover the footer. */
  children?: React.ReactNode
}

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

// A four-pointed spark between the words.
function Spark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-[0.42em] w-[0.42em] shrink-0" style={{ fill: "var(--ring)", filter: "drop-shadow(0 0 0.12em color-mix(in oklab, var(--ring) 70%, transparent))" }}>
      <path d="M12 0c1.2 7 4 9.8 12 12-8 2.2-10.8 5-12 12-1.2-7-4-9.8-12-12 8-2.2 10.8-5 12-12Z" />
    </svg>
  )
}

export function FooterReveal({
  revealHeight = 440,
  parallax = 80,
  wordmark = "Northlight",
  speed = 60,
  influence = 0.6,
  radius = 36,
  glow = "var(--primary)",
  footer,
  className,
  children,
}: FooterRevealProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const page = React.useRef<HTMLDivElement>(null)
  const foot = React.useRef<HTMLElement>(null)
  const inner = React.useRef<HTMLDivElement>(null)
  const shade = React.useRef<HTMLDivElement>(null)
  const track = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const [room, setRoom] = React.useState(0)
  const [units, setUnits] = React.useState(3)
  const height = !reduced && room ? Math.min(revealHeight, room) : revealHeight

  // Room in the scrolling area, and how many copies of the word fill the row.
  React.useEffect(() => {
    const el = root.current
    if (!el) return
    const scroller = scrollParent(el)
    const fit = () => {
      setRoom(scroller ? scroller.clientHeight : window.innerHeight)
      const unit = track.current?.firstElementChild as HTMLElement | null
      if (unit && unit.offsetWidth > 0) setUnits(Math.min(12, Math.ceil(el.offsetWidth / unit.offsetWidth) + 1))
    }
    fit()
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(fit)
    observer?.observe(el)
    if (scroller) observer?.observe(scroller)
    window.addEventListener("resize", fit)
    return () => {
      observer?.disconnect()
      window.removeEventListener("resize", fit)
    }
  }, [wordmark])

  const motion = React.useRef({ last: -1, speed: 0, dir: 1, x: 0 })

  useFrame(
    foot,
    (_, delta) => {
      const el = root.current
      const sheet = page.current
      const footEl = foot.current
      if (!el || !sheet || !footEl || delta <= 0) return
      const scroller = scrollParent(el)
      const at = scroller ? scroller.scrollTop : window.scrollY
      const bottom = scroller ? scroller.getBoundingClientRect().top + scroller.clientHeight : window.innerHeight
      const m = motion.current
      // Scrolling speed, smoothed, in pixels a second.
      const raw = m.last < 0 ? 0 : (at - m.last) / delta
      m.last = at
      m.speed = lerp(m.speed, raw, Math.min(1, delta * 7))
      if (Math.abs(m.speed) > 24) m.dir = m.speed > 0 ? 1 : -1

      // How much of the footer shows, from 0 to 1.
      const shown = clamp((bottom - sheet.getBoundingClientRect().bottom) / Math.max(footEl.offsetHeight, 1))
      const ease = 1 - (1 - shown) * (1 - shown)
      if (inner.current) inner.current.style.transform = `translate3d(0, ${((1 - ease) * parallax).toFixed(2)}px, 0)`
      if (shade.current) shade.current.style.opacity = ((1 - ease) * 0.55).toFixed(3)

      const row = track.current
      const unit = row?.firstElementChild as HTMLElement | null
      if (row && unit && unit.offsetWidth > 0) {
        const width = unit.offsetWidth
        m.x += (m.dir * speed + m.speed * influence) * delta
        m.x = ((m.x % width) + width) % width
        row.style.transform = `translate3d(${(-m.x).toFixed(2)}px, 0, 0)`
      }
    },
    !reduced
  )

  // With reduced motion everything sits where it belongs.
  React.useEffect(() => {
    if (!reduced) return
    if (inner.current) inner.current.style.transform = ""
    if (shade.current) shade.current.style.opacity = "0"
    if (track.current) track.current.style.transform = ""
  }, [reduced])

  // A link in the footer that takes keyboard focus while the page still
  // covers it: go to the end, so it can be seen.
  const onFocus = (event: React.FocusEvent<HTMLElement>) => {
    if (reduced || !root.current || !(event.target as HTMLElement).matches(":focus-visible")) return
    const scroller = scrollParent(root.current)
    if (scroller) {
      const end = scroller.scrollTop + root.current.getBoundingClientRect().bottom - (scroller.getBoundingClientRect().top + scroller.clientHeight)
      if (end > scroller.scrollTop) scroller.scrollTop = end
    } else {
      const end = window.scrollY + root.current.getBoundingClientRect().bottom - window.innerHeight
      if (end > window.scrollY) window.scrollTo(0, end)
    }
  }

  return (
    <div ref={root} className={cn("relative", className)}>
      <div
        ref={page}
        className="relative z-10 bg-background"
        style={{
          borderRadius: `0 0 ${radius}px ${radius}px`,
          boxShadow: `0 1px 0 var(--border), 0 28px 60px -22px color-mix(in oklab, ${glow} 55%, transparent), 0 70px 120px -50px color-mix(in oklab, ${glow} 45%, transparent)`,
        }}
      >
        {children}
      </div>
      <footer
        ref={foot}
        onFocus={onFocus}
        className="relative z-0 overflow-hidden bg-card text-foreground motion-safe:sticky motion-safe:bottom-0"
        style={{ height, marginTop: -radius, paddingTop: radius }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              "radial-gradient(70% 90% at 15% 110%, color-mix(in oklab, var(--primary) 46%, transparent), transparent 70%), radial-gradient(50% 70% at 92% 105%, color-mix(in oklab, var(--ring) 20%, transparent), transparent 70%)",
          }}
        />
        <div ref={inner} className="relative flex h-full flex-col will-change-transform">
          <div className="min-h-0 flex-1">{footer}</div>
          {wordmark ? (
            <div aria-hidden="true" className="overflow-hidden pb-[0.16em] font-pack-display text-[clamp(4.5rem,17vw,13.5rem)] leading-none tracking-display select-none">
              <div ref={track} className="flex w-max whitespace-nowrap will-change-transform">
                {Array.from({ length: units }, (_, i) => (
                  <span key={i} className="flex shrink-0 items-center gap-[0.22em] pr-[0.22em]">
                    <span>{wordmark}</span>
                    <Spark />
                    <span style={{ color: "var(--card)", paintOrder: "stroke fill", WebkitTextStroke: "0.04em color-mix(in oklab, var(--foreground) 80%, var(--card))" }}>{wordmark}</span>
                    <Spark />
                  </span>
                ))}
              </div>
            </div>
          ) : null}
        </div>
        <div ref={shade} aria-hidden="true" className="pointer-events-none absolute inset-0 bg-background opacity-0" />
      </footer>
    </div>
  )
}
