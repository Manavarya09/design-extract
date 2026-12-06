"use client"

// designlang effects: Diorama hero.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A hero built like a paper theatre: a lit sky, drifting clouds, a town on
// the horizon, two ranges of hills and a phone rising out of swaying leaves
// at the front. Every layer sits at its own depth, so they slide past each
// other as the page scrolls and as the pointer moves. All drawn in code.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, prefersReducedMotion, seeded, useFrame, useReducedMotion } from "./lib/fx"

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"
const mix = (color: string, share: number, into = "var(--background)") => `color-mix(in oklab, ${color} ${share}%, ${into})`

// ---------------------------------------------------------------------------
// The drawings. Worked out once from a fixed seed, so the server and the
// browser draw the same town, hills and leaves.

const VIEW_W = 1200

function drawTown() {
  const random = seeded(4127)
  let walls = ""
  let lights = ""
  let x = -30
  while (x < VIEW_W + 30) {
    const w = 30 + random() * 44
    const h = 46 + random() * 128
    const top = 220 - h
    const kind = random()
    if (kind < 0.22) walls += `M${x} 220V${top + 16}L${x + w / 2} ${top}L${x + w} ${top + 16}V220Z`
    else if (kind < 0.34) walls += `M${x} 220V${top + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w} ${top + w / 2}V220Z`
    else walls += `M${x} 220V${top}H${x + w}V220Z`
    const cols = Math.max(1, Math.floor((w - 10) / 12))
    const rows = Math.floor((h - 34) / 16)
    for (let r = 0; r < rows; r++)
      for (let c = 0; c < cols; c++)
        if (random() < 0.34) lights += `M${(x + 7 + c * 12).toFixed(1)} ${(top + 26 + r * 16).toFixed(1)}h5v7h-5Z`
    x += w + random() * 5
  }
  return { walls: walls.replace(/(\d+\.\d)\d+/g, "$1"), lights }
}

function drawHill(seed: number, base: number, swing: number) {
  const random = seeded(seed)
  const a = random() * 6
  const b = random() * 6
  let d = `M-40 300`
  for (let x = -40; x <= VIEW_W + 40; x += 24) {
    const y = base + Math.sin(x / 190 + a) * swing + Math.sin(x / 71 + b) * swing * 0.32
    d += `L${x} ${y.toFixed(1)}`
  }
  return `${d}L${VIEW_W + 40} 300Z`
}

type Plant = { x: number; back: boolean; phase: number; blades: { d: string; shade: number }[] }

function drawLeaves(): Plant[] {
  const random = seeded(9203)
  const plants: Plant[] = []
  const blade = (bx: number, angle: number, length: number, width: number) => {
    const tx = bx + Math.sin(angle) * length
    const ty = 300 - Math.cos(angle) * length
    const mx = (bx + tx) / 2 + Math.sin(angle) * length * 0.16
    const my = (300 + ty) / 2 - length * 0.1
    const px = Math.cos(angle) * width
    const py = Math.sin(angle) * width
    return `M${bx.toFixed(1)} 300Q${(mx + px).toFixed(1)} ${(my + py).toFixed(1)} ${tx.toFixed(1)} ${ty.toFixed(1)}Q${(mx - px * 0.25).toFixed(1)} ${(my - py * 0.25).toFixed(1)} ${bx.toFixed(1)} 300Z`
  }
  for (const back of [true, false]) {
    const count = back ? 11 : 9
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5 + (random() - 0.5) * 0.5) / count) * VIEW_W + (back ? 40 : 0)
      const size = (back ? 0.8 : 1) * (0.75 + random() * 0.5)
      const n = 7 + Math.floor(random() * 5)
      const blades = Array.from({ length: n }, (_, k) => {
        const angle = ((k + 0.5) / n - 0.5) * 2.5 + (random() - 0.5) * 0.2
        return { d: blade(x, angle, (120 + random() * 110) * size * (1 - Math.abs(angle) * 0.22), 26 * size), shade: random() }
      })
      plants.push({ x, back, phase: random() * 6.28, blades })
    }
  }
  return plants
}

const TOWN = drawTown()
const HILL_FAR = drawHill(71, 150, 34)
const HILL_NEAR = drawHill(38, 205, 26)
const PLANTS = drawLeaves()

const CLOUDS = [
  { at: 8, top: 10, width: 210, pace: 1.0 },
  { at: 34, top: 36, width: 150, pace: 0.7 },
  { at: 56, top: 6, width: 250, pace: 0.55 },
  { at: 78, top: 42, width: 130, pace: 0.85 },
  { at: 96, top: 17, width: 180, pace: 0.45 },
  { at: 20, top: 52, width: 120, pace: 0.6 },
  { at: 66, top: 26, width: 160, pace: 0.95 },
  { at: 110, top: 3, width: 140, pace: 0.75 },
]

/** A phone with a plain drawn screen, for when nothing else is given to stand in the leaves. */
function Handset() {
  const bezel = mix("var(--foreground)", 24)
  return (
    <div className="aspect-[9/19] w-full rounded-[2.4rem] border border-input p-2" style={{ background: bezel, boxShadow: `0 0 70px -10px ${mix("var(--primary)", 70, "transparent")}` }}>
      <div className="relative h-full w-full overflow-hidden rounded-[2rem] bg-background">
        <span className="absolute top-2.5 left-1/2 h-4 w-[30%] -translate-x-1/2 rounded-full" style={{ background: bezel }} />
        <div className="grid gap-2.5 px-4 pt-10">
          <div className="flex items-center justify-between">
            <span className="h-2.5 w-20 rounded-full bg-foreground" />
            <span className="size-6 rounded-full bg-[linear-gradient(135deg,var(--primary),var(--ring))]" />
          </div>
          <div className="h-20 rounded-card bg-primary shadow-[0_10px_30px_-8px_var(--primary)]">
            <span className="mt-4 ml-4 block h-2 w-16 rounded-full bg-primary-foreground opacity-70" />
            <span className="mt-2.5 ml-4 block h-4 w-24 rounded-full bg-primary-foreground" />
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2.5 rounded-card border border-border bg-card p-2.5">
              <span className={cn("size-2.5 rounded-full", i === 0 ? "bg-ring shadow-[0_0_8px_1px_var(--ring)]" : "bg-input")} />
              <span className="h-2 flex-1 rounded-full bg-input" />
              <span className="h-2 w-6 rounded-full bg-input" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------------------

export type DioramaHeroProps = {
  /** The words and buttons, set over the sky at the top. */
  children?: React.ReactNode
  /** What stands in the leaves at the front. Left out, a drawn phone; null for nothing. */
  subject?: React.ReactNode
  /** Width of whatever stands in the leaves, in pixels. */
  subjectWidth?: number
  /** How far the layers slide past each other as the page scrolls. 0 turns it off. */
  depth?: number
  /** How far the layers follow the pointer. 0 turns it off. */
  follow?: number
  /** A slow side-to-side drift of the whole scene when left alone. 0 holds it still. */
  sway?: number
  /** How fast the clouds cross. 0 parks them. */
  wind?: number
  /** How many clouds, up to 8. */
  clouds?: number
  /** Draw the town on the horizon. */
  town?: boolean
  /** The colour the sky, hills and leaves are mixed from. Any CSS colour. */
  color?: string
  /** Colour of the low sun, its glow and the lit windows. Any CSS colour. */
  glowColor?: string
  /** Smallest height of the hero in pixels. */
  minHeight?: number
  className?: string
}

export function DioramaHero({
  children,
  subject,
  subjectWidth = 210,
  depth = 1,
  follow = 1,
  sway = 1,
  wind = 1,
  clouds = 6,
  town = true,
  color = "var(--primary)",
  glowColor = "var(--ring)",
  minHeight = 640,
  className,
}: DioramaHeroProps) {
  const root = React.useRef<HTMLElement>(null)
  const riser = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const pointer = React.useRef({ x: 0, y: 0, inside: false })
  const eased = React.useRef({ x: 0, y: 0 })
  const parts = React.useRef({
    scroller: null as HTMLElement | null,
    layers: [] as { el: HTMLElement; scroll: number; follow: number }[],
    clouds: [] as HTMLElement[],
    plants: [] as SVGGElement[],
    width: 1,
  })

  React.useEffect(() => {
    const el = root.current
    if (!el) return
    let scroller: HTMLElement | null = null
    for (let up = el.parentElement; up; up = up.parentElement) {
      const flow = getComputedStyle(up).overflowY
      if (flow === "auto" || flow === "scroll") {
        scroller = up
        break
      }
    }
    const read = () => {
      parts.current = {
        scroller,
        layers: Array.from(el.querySelectorAll<HTMLElement>("[data-fx-layer]")).map((layer) => ({
          el: layer,
          scroll: Number(layer.dataset.scroll) || 0,
          follow: Number(layer.dataset.follow) || 0,
        })),
        clouds: Array.from(el.querySelectorAll<HTMLElement>("[data-fx-cloud]")),
        plants: Array.from(el.querySelectorAll<SVGGElement>("[data-fx-plant]")),
        width: el.clientWidth || 1,
      }
    }
    read()
    const resize = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(read)
    resize?.observe(el)
    return () => resize?.disconnect()
  }, [clouds, town, subject])

  // With reduced motion everything goes back to where it was drawn.
  React.useEffect(() => {
    if (!reduced) return
    const { layers, clouds: drifting, plants } = parts.current
    layers.forEach((layer) => (layer.el.style.transform = ""))
    drifting.forEach((cloud) => (cloud.style.transform = ""))
    plants.forEach((plant) => plant.removeAttribute("transform"))
  }, [reduced])

  // The subject comes up out of the leaves once, on arrival.
  React.useEffect(() => {
    const el = riser.current
    if (!el || prefersReducedMotion() || typeof el.animate !== "function") return
    const rise = el.animate(
      [
        { transform: "translateY(46%)", opacity: 0.4 },
        { transform: "translateY(0)", opacity: 1 },
      ],
      { duration: 1300, easing: EASE, fill: "backwards" }
    )
    return () => rise.cancel()
  }, [])

  useFrame(
    root,
    (time, delta) => {
      const el = root.current
      if (!el) return
      const { scroller, layers, clouds: drifting, plants, width } = parts.current
      const box = el.getBoundingClientRect()
      const top = scroller ? scroller.getBoundingClientRect().top : 0
      const gone = clamp((top - box.top) / Math.max(box.height, 1))
      const goalX = (pointer.current.inside ? pointer.current.x * follow : 0) + Math.sin(time * 0.4) * 0.45 * sway
      const goalY = pointer.current.inside ? pointer.current.y * follow : 0
      const k = 1 - Math.exp(-delta * 4)
      eased.current.x += (goalX - eased.current.x) * k
      eased.current.y += (goalY - eased.current.y) * k
      for (const layer of layers) {
        const x = -eased.current.x * layer.follow
        const y = gone * layer.scroll * depth - eased.current.y * layer.follow * 0.35
        layer.el.style.transform = `translate3d(${x.toFixed(2)}px, ${y.toFixed(2)}px, 0)`
      }
      // Clouds cross a band a little wider than the hero and come round again.
      for (const cloud of drifting) {
        const start = Number(cloud.dataset.at)
        const pace = Number(cloud.dataset.pace)
        const now = ((start + 20 + time * wind * pace * 1.6) % 140) - 20
        cloud.style.transform = `translate3d(${(((now - start) / 100) * width).toFixed(1)}px, 0, 0)`
      }
      for (const plant of plants) {
        const lean = Math.sin(time * 0.9 + Number(plant.dataset.phase)) * 2.4 + eased.current.x * 1.2
        plant.setAttribute("transform", `rotate(${lean.toFixed(2)} ${plant.dataset.x} 300)`)
      }
    },
    !reduced
  )

  const shown = CLOUDS.slice(0, clamp(Math.round(clouds), 0, CLOUDS.length))
  const layer = (scroll: number, drift: number) => ({ "data-fx-layer": "", "data-scroll": scroll, "data-follow": drift })
  const band = "pointer-events-none absolute -inset-x-[6%] bottom-0 will-change-transform"

  return (
    <section
      ref={root}
      className={cn("relative isolate w-full overflow-hidden bg-background text-foreground", className)}
      style={{ minHeight }}
      onPointerMove={(event) => {
        const box = event.currentTarget.getBoundingClientRect()
        pointer.current = { x: ((event.clientX - box.left) / box.width) * 2 - 1, y: ((event.clientY - box.top) / box.height) * 2 - 1, inside: true }
      }}
      onPointerLeave={() => (pointer.current.inside = false)}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        {/* Sky, and the low sun behind the town. */}
        <div {...layer(120, 0)} className="absolute -inset-y-[20%] inset-x-0" style={{ background: `linear-gradient(to bottom, var(--background) 22%, ${mix(color, 42)} 68%, ${mix(glowColor, 34, mix(color, 50))} 100%)` }} />
        <div {...layer(96, 6)} className="absolute bottom-[26%] left-[64%] will-change-transform">
          <span className="block size-28 rounded-full" style={{ background: glowColor, boxShadow: `0 0 0 22px ${mix(glowColor, 16, "transparent")}, 0 0 140px 50px ${mix(glowColor, 50, "transparent")}` }} />
        </div>

        <div {...layer(100, 10)} className="absolute inset-0 will-change-transform">
          {shown.map((cloud) => (
            <svg
              key={cloud.at}
              data-fx-cloud=""
              data-at={cloud.at}
              data-pace={cloud.pace}
              viewBox="0 0 200 80"
              className="absolute h-auto will-change-transform"
              style={{ left: `${cloud.at}%`, top: `${cloud.top}%`, width: cloud.width, marginLeft: -cloud.width / 2, fill: "var(--foreground)", opacity: 0.12 }}
            >
              <rect x="14" y="44" width="172" height="34" rx="17" />
              <circle cx="66" cy="42" r="26" />
              <circle cx="110" cy="32" r="32" />
              <circle cx="150" cy="48" r="20" />
            </svg>
          ))}
        </div>

        {town ? (
          <svg {...layer(70, 14)} viewBox={`0 0 ${VIEW_W} 220`} preserveAspectRatio="xMidYMax slice" className={cn(band, "bottom-[24%] h-[30%] min-h-40 w-[112%]")}>
            <path d={TOWN.walls} fill={mix(color, 30)} />
            <path d={TOWN.lights} fill={glowColor} opacity="0.9" />
          </svg>
        ) : null}
        <svg {...layer(46, 22)} viewBox={`0 0 ${VIEW_W} 300`} preserveAspectRatio="none" className={cn(band, "h-[44%] w-[112%]")}>
          <path d={HILL_FAR} fill={mix(color, 46)} />
        </svg>
        <svg {...layer(22, 32)} viewBox={`0 0 ${VIEW_W} 300`} preserveAspectRatio="none" className={cn(band, "h-[36%] w-[112%]")}>
          <path d={HILL_NEAR} fill={mix(color, 62)} />
        </svg>
      </div>

      {children ? (
        <div {...layer(140, 0)} className="relative z-10 will-change-transform">
          {children}
        </div>
      ) : null}

      {subject === null ? null : (
        <div {...layer(-80, 40)} className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center will-change-transform" style={{ height: "46%" }}>
          <div ref={riser} className="max-w-[70%]" style={{ width: subjectWidth }} aria-hidden={subject === undefined ? true : undefined}>
            {subject === undefined ? <Handset /> : subject}
          </div>
        </div>
      )}

      {/* Leaves at the front, over the lower part of whatever stands in them. */}
      <svg {...layer(0, 56)} aria-hidden="true" viewBox={`0 0 ${VIEW_W} 300`} preserveAspectRatio="xMidYMax slice" className={cn(band, "z-20 h-[34%] min-h-44 w-[112%] translate-y-[8%]")}>
        {PLANTS.map((plant, i) => (
          <g key={i} data-fx-plant="" data-x={plant.x.toFixed(1)} data-phase={plant.phase.toFixed(2)}>
            {plant.blades.map((blade, k) => (
              <path key={k} d={blade.d} fill={plant.back ? mix(color, 52 + blade.shade * 16) : mix(color, 74 + blade.shade * 26)} />
            ))}
          </g>
        ))}
        <path d={`M-40 300V286Q${VIEW_W / 2} 262 ${VIEW_W + 40} 286V300Z`} fill={mix(color, 88)} />
      </svg>
    </section>
  )
}
