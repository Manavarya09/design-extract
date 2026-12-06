"use client"

// designlang effects: Parting headline.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A pinned headline with a slim lit window standing in the middle of it. As
// the page scrolls the window widens to the full screen and each half of
// every line rides its edge outwards and off the stage. The picture in the
// window is drawn in code from the theme, or you pass your own.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, lerp, seeded, useReducedMotion } from "./lib/fx"

export type PartingHeadlineProps = {
  /** The headline. "/" starts a new line and "|" marks where a line parts; without one it parts at the middle space. */
  text?: string
  /** How long it stays pinned, in screens of scrolling. */
  length?: number
  /** Size of the letters, as a percentage of the stage width. Long lines shrink to fit. */
  size?: number
  /** Width of the window at the start, as a percentage of the stage. */
  stripWidth?: number
  /** Height of the window at the start, as a percentage of the stage. */
  stripHeight?: number
  /** How far the picture is zoomed in at the start. 1 is no zoom. */
  zoom?: number
  /** First colour of the drawn picture, and of the glow on the letters. */
  accent?: string
  /** Second colour of the drawn picture. */
  glow?: string
  /** Your own picture for the window, in place of the drawn one. It fills the stage. */
  panel?: React.ReactNode
  /** The element the readable headline is written as. */
  as?: "h1" | "h2" | "h3" | "p"
  className?: string
  /** Shown at the foot of the stage once the window has opened. */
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

const span = (p: number, from: number, to: number) => clamp((p - from) / (to - from))
const round = (n: number) => Math.round(n * 100) / 100

// "Fewer|gaps/Fuller|days" as [["Fewer", "gaps"], ["Fuller", "days"]].
function halves(text: string): [string, string][] {
  return text
    .split("/")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      let at = line.indexOf("|")
      if (at < 0) {
        const mid = line.length / 2
        const spaces = [...line].map((ch, i) => (ch === " " ? i : -1)).filter((i) => i >= 0)
        at = spaces.length ? spaces.reduce((best, i) => (Math.abs(i - mid) < Math.abs(best - mid) ? i : best)) : Math.ceil(mid)
        return [line.slice(0, at).trim(), line.slice(at).trim()] as [string, string]
      }
      return [line.slice(0, at).trim(), line.slice(at + 1).replace(/\|/g, "").trim()] as [string, string]
    })
}

// Everything on the stage for one moment of the scroll (p from 0 to 1).
function moment(p: number, stripWidth: number, stripHeight: number, zoom: number) {
  const open = span(p, 0.04, 0.62)
  const w = lerp(stripWidth, 100, open)
  const h = lerp(stripHeight, 100, open)
  const x = round((100 - w) / 2)
  const y = round((100 - h) / 2)
  const late = span(p, 0.66, 0.88)
  return {
    clip: open >= 0.999 ? "none" : `inset(${y}% ${x}% round ${round(14 * (1 - open))}px)`,
    halo: { top: `${y}%`, bottom: `${y}%`, left: `${x}%`, right: `${x}%`, opacity: String(round(0.75 * (1 - open))) },
    scale: `scale(${round(lerp(zoom, 1, span(p, 0.04, 0.7)))})`,
    left: `translateX(${round(-w / 2)}cqw)`,
    right: `translateX(${round(w / 2)}cqw)`,
    words: String(round(1 - span(p, 0.5, 0.64))),
    caption: String(round(late * late * (3 - 2 * late))),
  }
}

// The drawn picture: a diary of appointment slots, some picked out in the second colour.
const SLOTS = (() => {
  const random = seeded(23)
  return Array.from({ length: 12 * 9 }, (_, i) => ({ x: i % 12, y: Math.floor(i / 12), level: random() }))
})()

function Diary({ accent, glow }: { accent: string; glow: string }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0"
      style={{ backgroundColor: accent, backgroundImage: `linear-gradient(140deg, color-mix(in oklab, ${accent} 76%, var(--primary-foreground)), ${accent} 48%, color-mix(in oklab, ${accent} 72%, var(--background)))` }}
    >
      <svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full">
        {SLOTS.map((slot, i) => (
          <rect
            key={i}
            x={slot.x * 100 + 8}
            y={slot.y * 100 + 8}
            width="84"
            height="84"
            rx="14"
            style={{ fill: slot.level > 0.86 ? glow : "var(--primary-foreground)" }}
            opacity={slot.level > 0.86 ? 0.95 : slot.level > 0.5 ? 0.22 : 0.1}
          />
        ))}
      </svg>
    </div>
  )
}

export function PartingHeadline({
  text = "Fewer|gaps/Fuller|days",
  length = 2,
  size = 15,
  stripWidth = 9,
  stripHeight = 46,
  zoom = 1.25,
  accent = "var(--primary)",
  glow = "var(--ring)",
  panel,
  as: Tag = "h2",
  className,
  children,
}: PartingHeadlineProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const clip = React.useRef<HTMLDivElement>(null)
  const halo = React.useRef<HTMLDivElement>(null)
  const picture = React.useRef<HTMLDivElement>(null)
  const words = React.useRef<HTMLDivElement>(null)
  const caption = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const rows = halves(text)
  const longest = Math.max(3, ...rows.flatMap(([a, b]) => [a.length, b.length]))
  const first = moment(0, stripWidth, stripHeight, zoom)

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
      // With reduced motion it rests at the start: the headline whole, the
      // window a strip, and the caption already showing.
      const p = reduced || travel <= 0 ? 0 : clamp((top - el.getBoundingClientRect().top) / travel)
      const m = moment(p, stripWidth, stripHeight, zoom)
      if (clip.current) clip.current.style.clipPath = m.clip
      if (halo.current) Object.assign(halo.current.style, m.halo)
      if (picture.current) picture.current.style.transform = m.scale
      if (words.current) {
        words.current.style.opacity = m.words
        for (const half of Array.from(words.current.querySelectorAll<HTMLElement>("[data-half]"))) {
          half.style.transform = half.dataset.half === "left" ? m.left : m.right
        }
      }
      if (caption.current) caption.current.style.opacity = reduced ? "1" : m.caption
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
  }, [reduced, length, stripWidth, stripHeight, zoom, text, size])

  const room = "var(--fx-room, 100svh)"

  return (
    <div
      ref={root}
      className={cn("relative", className)}
      style={{ height: reduced ? room : `calc(${room} * ${1 + Math.max(0.5, length)})` }}
    >
      <Tag className="sr-only">{rows.map(([a, b]) => `${a} ${b}`).join(" ")}</Tag>
      <div className="sticky top-0 overflow-hidden bg-background text-foreground" style={{ height: room, containerType: "size" }}>
        <div
          ref={halo}
          aria-hidden="true"
          className="pointer-events-none absolute blur-3xl"
          style={{ ...first.halo, backgroundImage: `linear-gradient(to bottom, ${accent}, ${glow})` }}
        />
        <div ref={clip} className="absolute inset-0" style={{ clipPath: first.clip }}>
          <div ref={picture} className="absolute inset-0 will-change-transform" style={{ transform: first.scale }}>
            {panel ?? <Diary accent={accent} glow={glow} />}
          </div>
        </div>

        <div
          ref={words}
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex flex-col justify-center gap-[0.1em] font-pack-display uppercase leading-[0.82] tracking-display"
          style={{
            opacity: first.words,
            fontSize: `min(${round(Math.min(size, 68 / longest))}cqw, ${round(74 / Math.max(rows.length, 1))}cqh)`,
            textShadow: `0 0 0.6em color-mix(in oklab, ${accent} 38%, transparent)`,
          }}
        >
          {rows.map(([a, b], i) => (
            <div key={i} className="relative h-[0.86em]">
              <span data-half="left" className="absolute right-1/2 top-0 whitespace-nowrap pr-[0.09em] will-change-transform" style={{ transform: first.left }}>
                {a}
              </span>
              <span data-half="right" className="absolute left-1/2 top-0 whitespace-nowrap pl-[0.09em] will-change-transform" style={{ transform: first.right }}>
                {b}
              </span>
            </div>
          ))}
        </div>

        {children ? (
          <div ref={caption} className="absolute inset-x-0 bottom-0 focus-within:!opacity-100" style={{ opacity: first.caption }}>
            {children}
          </div>
        ) : null}
      </div>
    </div>
  )
}
