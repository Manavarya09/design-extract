"use client"

// designlang effects: Twin window hero.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A pinned hero. One scene is seen through two tall windows that sit out of
// step; as the page scrolls they slide level, close the gap between them and
// open out to the full screen, and one very large word rises from behind the
// skyline. The scene is drawn in code from the theme, or you pass your own.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, seeded, useReducedMotion } from "./lib/fx"

export type TwinWindowHeroProps = {
  /** The very large word that rises behind the skyline. */
  word?: string
  /** How long the hero stays pinned, in screens of scrolling. */
  length?: number
  /** Width of the two windows together at the start, as a percentage of the stage. */
  windowWidth?: number
  /** Height of the windows at the start, as a percentage of the stage. */
  windowHeight?: number
  /** How far the two windows start out of step, as a percentage of the stage height. */
  offset?: number
  /** The gap between the windows at the start, as a percentage of the stage width. */
  gap?: number
  /** How far the scene is zoomed in at the start. 1 is no zoom. */
  zoom?: number
  /** The colour of the sky. */
  accent?: string
  /** The colour of the low sun and the lit windows. */
  glow?: string
  /** The colour of the word. It sits on the sky colour. */
  wordColor?: string
  /** Your own scene behind the word, in place of the drawn sky. */
  scene?: React.ReactNode
  /** Your own cut-out in front of the word, in place of the drawn skyline. */
  foreground?: React.ReactNode
  /** Shown around the windows at the start; fades as they join. */
  intro?: React.ReactNode
  className?: string
  /** Shown over the foot of the scene once it has opened: heading, line, button. */
  children?: React.ReactNode
}

const useIsoEffect = typeof window !== "undefined" ? React.useLayoutEffect : React.useEffect

// The nearest ancestor that scrolls up and down, or null for the window.
function scrollParent(el: Element): HTMLElement | null {
  for (let node = el.parentElement; node; node = node.parentElement) {
    const flow = getComputedStyle(node).overflowY
    if (flow === "auto" || flow === "scroll") return node
  }
  return null
}

const smooth = (x: number) => x * x * (3 - 2 * x)
const part = (p: number, from: number, to: number) => smooth(clamp((p - from) / (to - from)))
const round = (n: number) => Math.round(n * 100) / 100

type Geometry = { w: number; h: number; o: number; g: number; zoom: number }

// Everything on the stage, for one moment of the scroll (p from 0 to 1):
//   0.00 to 0.30  the windows slide level
//   0.30 to 0.44  the gap between them closes
//   0.44 to 0.84  the joined frame opens to the full stage
//   0.64 to 0.92  the word rises; 0.82 to 0.94 the copy arrives
function moment(p: number, geo: Geometry) {
  const open = part(p, 0.44, 0.84)
  const w = lerp(geo.w, 100, open)
  const h = lerp(geo.h, 100, open)
  const o = geo.o * (1 - part(p, 0, 0.3))
  const g = geo.g * (1 - part(p, 0.3, 0.44))
  const y = (100 - h) / 2
  const x0 = round((100 - w) / 2)
  const x3 = round(50 + w / 2)
  const x1 = round(50 - g / 2 + (g < 0.02 ? 0.05 : 0))
  const x2 = round(50 + g / 2)
  const rect = (a: number, b: number, t: number, u: number) =>
    `${a}% ${round(t)}%, ${b}% ${round(t)}%, ${b}% ${round(u)}%, ${a}% ${round(u)}%, ${a}% ${round(t)}%`
  const rise = part(p, 0.64, 0.92)
  const copy = part(p, 0.82, 0.94)
  return {
    clip: open >= 0.999 ? "none" : `polygon(${rect(x0, x1, y + o, 100 - y + o)}, ${rect(x2, x3, y - o, 100 - y - o)}, ${x0}% ${round(y + o)}%)`,
    scale: `scale(${round(lerp(geo.zoom, 1, smooth(clamp(p / 0.84))))})`,
    wordShift: `translateY(${round(38 * (1 - rise))}%)`,
    wordOpacity: String(round(part(p, 0.64, 0.74))),
    copyOpacity: String(round(copy)),
    copyShift: `translateY(${round(24 * (1 - copy))}px)`,
    introOpacity: String(round(1 - part(p, 0, 0.36))),
  }
}

// Two rows of towers, the same on the server and in the browser.
function towers(seed: number, top: number, bottom: number, min: number, max: number) {
  const random = seeded(seed)
  const out: { x: number; y: number; w: number; lit: { x: number; y: number }[] }[] = []
  for (let x = 0; x < 1200; ) {
    const w = min + random() * (max - min)
    const y = top + random() * random() * (bottom - top)
    const lit: { x: number; y: number }[] = []
    for (let row = y + 14; row < bottom + 30; row += 16) {
      for (let col = x + 8; col < x + w - 10; col += 13) if (random() < 0.22) lit.push({ x: col, y: row })
    }
    out.push({ x, y, w: w + 1, lit })
    x += w
  }
  return out
}

const BACK = towers(11, 20, 250, 46, 96)
const FRONT = towers(5, 150, 300, 60, 130)

function Skyline({ glow, accent }: { glow: string; accent: string }) {
  return (
    <svg viewBox="0 0 1200 520" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-[72%] w-full" aria-hidden="true">
      <g style={{ fill: `color-mix(in oklab, var(--background) 58%, ${accent})` }}>
        {BACK.map((t, i) => (
          <rect key={i} x={t.x} y={t.y} width={t.w} height={520 - t.y} />
        ))}
      </g>
      <g style={{ fill: glow }} opacity="0.5">
        {BACK.flatMap((t, i) => t.lit.filter((_, n) => n % 2 === 0).map((l, n) => <rect key={`${i}-${n}`} x={l.x} y={l.y} width="5" height="7" />))}
      </g>
      <g style={{ fill: `color-mix(in oklab, var(--background) 84%, ${accent})` }}>
        {FRONT.map((t, i) => (
          <rect key={i} x={t.x} y={t.y} width={t.w} height={520 - t.y} />
        ))}
      </g>
      <g style={{ fill: glow }} opacity="0.85">
        {FRONT.flatMap((t, i) => t.lit.filter((l) => l.y < 330).map((l, n) => <rect key={`${i}-${n}`} x={l.x} y={l.y} width="5" height="7" />))}
      </g>
    </svg>
  )
}

export function TwinWindowHero({
  word = "Harbor",
  length = 2.5,
  windowWidth = 50,
  windowHeight = 64,
  offset = 7,
  gap = 1.2,
  zoom = 1.14,
  accent = "var(--primary)",
  glow = "var(--ring)",
  wordColor = "var(--primary-foreground)",
  scene,
  foreground,
  intro,
  className,
  children,
}: TwinWindowHeroProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const clip = React.useRef<HTMLDivElement>(null)
  const back = React.useRef<HTMLDivElement>(null)
  const front = React.useRef<HTMLDivElement>(null)
  const head = React.useRef<HTMLDivElement>(null)
  const copy = React.useRef<HTMLDivElement>(null)
  const lead = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const wide: Geometry = { w: windowWidth, h: windowHeight, o: offset, g: gap, zoom }
  const first = moment(0, wide)

  useIsoEffect(() => {
    const el = root.current
    if (!el) return
    const scroller = scrollParent(el)
    let raf = 0
    const update = () => {
      raf = 0
      const room = scroller ? scroller.clientHeight : window.innerHeight
      const top = scroller ? scroller.getBoundingClientRect().top : 0
      el.style.setProperty("--fx-room", `${room}px`)
      const travel = el.offsetHeight - room
      const p = reduced || travel <= 0 ? 1 : clamp((top - el.getBoundingClientRect().top) / travel)
      // A phone is already tall and narrow, so its windows start wider.
      const narrow = el.clientWidth < 640
      const geo = narrow ? { ...wide, w: Math.min(92, wide.w * 1.76), h: wide.h * 0.84, o: wide.o * 0.7, g: wide.g * 2 } : wide
      const m = moment(p, geo)
      if (clip.current) clip.current.style.clipPath = m.clip
      if (back.current) back.current.style.transform = m.scale
      if (front.current) front.current.style.transform = m.scale
      if (head.current) {
        head.current.style.transform = m.wordShift
        head.current.style.opacity = m.wordOpacity
      }
      if (copy.current) {
        copy.current.style.opacity = m.copyOpacity
        copy.current.style.transform = m.copyShift
        copy.current.style.pointerEvents = p > 0.85 ? "" : "none"
      }
      if (lead.current) {
        lead.current.style.opacity = m.introOpacity
        lead.current.style.visibility = p > 0.36 ? "hidden" : ""
      }
    }
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(update)
    }
    const target: HTMLElement | Window = scroller || window
    target.addEventListener("scroll", queue, { passive: true })
    window.addEventListener("resize", queue)
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(queue)
    observer?.observe(el)
    if (scroller) observer?.observe(scroller)
    update()
    return () => {
      target.removeEventListener("scroll", queue)
      window.removeEventListener("resize", queue)
      observer?.disconnect()
      if (raf) cancelAnimationFrame(raf)
    }
  }, [reduced, length, windowWidth, windowHeight, offset, gap, zoom])

  const room = "var(--fx-room, 100svh)"

  return (
    <div
      ref={root}
      className={cn("relative", className)}
      style={{ height: reduced ? room : `calc(${room} * ${1 + Math.max(0.5, length)})` }}
    >
      <div className="sticky top-0 overflow-hidden bg-background" style={{ height: room, containerType: "size" }}>
        <div ref={clip} className="absolute inset-0" style={{ clipPath: first.clip }}>
          <div ref={back} className="absolute inset-0 will-change-transform" style={{ transform: first.scale }}>
            {scene ?? (
              <div
                aria-hidden="true"
                className="absolute inset-0"
                style={{
                  backgroundColor: accent,
                  backgroundImage: `radial-gradient(46% 40% at 50% 62%, color-mix(in srgb, ${glow} 62%, transparent), transparent 100%), linear-gradient(to bottom, color-mix(in oklab, ${accent} 72%, var(--background)), ${accent} 50%)`,
                }}
              />
            )}
          </div>
          <div
            className="absolute inset-x-0 top-[4%] overflow-hidden pb-[12cqh] pt-[0.08em]"
            style={{ fontSize: `min(${round(Math.min(20, 118 / Math.max(word.length, 3)))}cqw, 44cqh)` }}
            aria-hidden="true"
          >
            <div
              ref={head}
              className="whitespace-nowrap text-center font-pack-display uppercase leading-[0.8] tracking-display will-change-transform"
              style={{
                transform: first.wordShift,
                opacity: first.wordOpacity,
                color: wordColor,
                textShadow: `0 0 0.4em color-mix(in oklab, ${glow} 45%, transparent)`,
              }}
            >
              {word}
            </div>
          </div>
          <div ref={front} className="absolute inset-0 origin-bottom will-change-transform" style={{ transform: first.scale }}>
            {foreground ?? <Skyline glow={glow} accent={accent} />}
          </div>
        </div>

        {intro ? (
          <div ref={lead} className="pointer-events-none absolute inset-0 [&_a]:pointer-events-auto [&_button]:pointer-events-auto" style={{ opacity: first.introOpacity }}>
            {intro}
          </div>
        ) : null}

        {children ? (
          <div
            ref={copy}
            className="absolute inset-x-0 bottom-0 text-foreground focus-within:!translate-y-0 focus-within:!opacity-100"
            style={{ opacity: first.copyOpacity, transform: first.copyShift }}
          >
            {children}
          </div>
        ) : null}
      </div>
    </div>
  )
}
