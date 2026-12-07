"use client"

// designlang effects: Diorama hero.
// Written by the designlang author; no third-party code. Reworked from one of our own sites.
// A hero built like a paper theatre out of real pictures: a dusk sky,
// drifting clouds, a town on the horizon, a range of hills and a phone
// standing in meadow grass at the front. Every layer sits at its own depth,
// so they slide past each other as the page scrolls and as the pointer
// moves. The five pictures are WebP files with transparent backgrounds.
// By default they load from designlang.app, so it works the moment it is
// installed; for your own site, copy them from
// designlang.app/library-art/diorama/ into your public folder and point the
// art prop at them, or pass your own pictures.

import * as React from "react"

import { cn } from "@/lib/utils"

import { clamp, prefersReducedMotion, useFrame, useReducedMotion } from "./lib/fx"

const EASE = "cubic-bezier(0.22, 1, 0.36, 1)"

/** The five pictures the scene is built from. Each strip repeats sideways without a seam. */
export type DioramaArt = {
  /** Clouds on a transparent background, one long row. */
  clouds: string
  /** The town, a wide strip with a flat base. */
  town: string
  /** The hills, a wide strip that fills to its bottom edge. */
  hills: string
  /** The grass at the front, a wide strip that fills to its bottom edge. */
  grass: string
  /** The phone, cut out, seen straight on. */
  phone: string
}

const ART: DioramaArt = {
  clouds: "https://designlang.app/library-art/diorama/clouds.webp",
  town: "https://designlang.app/library-art/diorama/town.webp",
  hills: "https://designlang.app/library-art/diorama/hills.webp",
  grass: "https://designlang.app/library-art/diorama/grass.webp",
  phone: "https://designlang.app/library-art/diorama/phone.webp",
}

// Width over height of the cloud picture, to know when it has gone once round.
const CLOUD_SHAPE = 4600 / 640
// The colours of the dusk sky, top to horizon, and of the land under the hills.
const SKY = ["#0f1833", "#2b3970", "#8d6c8c", "#d59371"]
const LAND = "#172c36"

const strip = (src: string): React.CSSProperties => ({
  backgroundImage: `url(${src})`,
  backgroundRepeat: "repeat-x",
  backgroundPosition: "center bottom",
  backgroundSize: "auto 100%",
})

/** The phone picture with a plain drawn screen on it, for when nothing else is given to stand in the grass. */
function Handset({ src }: { src: string }) {
  return (
    <div className="relative aspect-[976/2060] w-full">
      <img src={src} alt="" className="absolute inset-0 size-full" loading="lazy" decoding="async" draggable={false} />
      <div className="absolute inset-x-[3.4%] inset-y-[1.5%] overflow-hidden rounded-[13%/6%] bg-background">
        <span className="absolute top-[2%] left-1/2 aspect-square w-[5%] -translate-x-1/2 rounded-full bg-foreground opacity-80" />
        <div className="grid gap-2.5 px-4 pt-10">
          <div className="flex items-center justify-between">
            <span className="h-2.5 w-20 rounded-full bg-foreground" />
            <span className="size-6 rounded-full bg-primary" />
          </div>
          <div className="h-20 rounded-card bg-primary">
            <span className="mt-4 ml-4 block h-2 w-16 rounded-full bg-primary-foreground opacity-70" />
            <span className="mt-2.5 ml-4 block h-4 w-24 rounded-full bg-primary-foreground" />
          </div>
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-2.5 rounded-card border border-border bg-card p-2.5">
              <span className={cn("size-2.5 rounded-full", i === 0 ? "bg-ring" : "bg-input")} />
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
  /** What stands in the grass at the front. Left out, the phone; null for nothing. */
  subject?: React.ReactNode
  /** Width of whatever stands in the grass, in pixels. */
  subjectWidth?: number
  /** How far the layers slide past each other as the page scrolls. 0 turns it off. */
  depth?: number
  /** How far the layers follow the pointer. 0 turns it off. */
  follow?: number
  /** A slow side-to-side drift of the whole scene, and the lean of the grass, when left alone. 0 holds it still. */
  sway?: number
  /** How fast the clouds cross. 0 parks them. */
  wind?: number
  /** Show the clouds. */
  clouds?: boolean
  /** Show the town on the horizon. */
  town?: boolean
  /** Your own pictures, in place of any of the five. */
  art?: Partial<DioramaArt>
  /** Smallest height of the hero in pixels. */
  minHeight?: number
  className?: string
}

export function DioramaHero({
  children,
  subject,
  subjectWidth = 190,
  depth = 1,
  follow = 1,
  sway = 1,
  wind = 1,
  clouds = true,
  town = true,
  art,
  minHeight = 640,
  className,
}: DioramaHeroProps) {
  const root = React.useRef<HTMLElement>(null)
  const riser = React.useRef<HTMLDivElement>(null)
  const sky = React.useRef<HTMLDivElement>(null)
  const grass = React.useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const pointer = React.useRef({ x: 0, y: 0, inside: false })
  const eased = React.useRef({ x: 0, y: 0 })
  const parts = React.useRef({
    scroller: null as HTMLElement | null,
    layers: [] as { el: HTMLElement; scroll: number; follow: number }[],
  })
  const pictures = { ...ART, ...art }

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
    parts.current = {
      scroller,
      layers: Array.from(el.querySelectorAll<HTMLElement>("[data-fx-layer]")).map((layer) => ({
        el: layer,
        scroll: Number(layer.dataset.scroll) || 0,
        follow: Number(layer.dataset.follow) || 0,
      })),
    }
  }, [clouds, town, subject])

  // With reduced motion everything goes back to where it was placed.
  React.useEffect(() => {
    if (!reduced) return
    parts.current.layers.forEach((layer) => (layer.el.style.transform = ""))
    if (sky.current) sky.current.style.backgroundPositionX = ""
    if (grass.current) grass.current.style.transform = ""
  }, [reduced])

  // The subject comes up out of the grass once, on arrival.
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
      const { scroller, layers } = parts.current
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
      // The clouds cross and come round again: the picture repeats sideways.
      if (sky.current) {
        const round = sky.current.clientHeight * CLOUD_SHAPE || 1
        sky.current.style.backgroundPositionX = `${(-(time * wind * 9) % round).toFixed(1)}px`
      }
      // The grass leans a little, from its roots.
      if (grass.current) {
        const lean = (Math.sin(time * 0.9) * 0.5 + eased.current.x * 0.35) * Math.min(sway + follow, 1)
        grass.current.style.transform = `skewX(${lean.toFixed(3)}deg)`
      }
    },
    !reduced
  )

  const layer = (scroll: number, drift: number) => ({ "data-fx-layer": "", "data-scroll": scroll, "data-follow": drift })
  const band = "pointer-events-none absolute -inset-x-[6%] will-change-transform"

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
        {/* The sky: the page's own background where the words sit, then dusk down to a warm horizon. */}
        <div
          {...layer(120, 0)}
          className="absolute -inset-y-[20%] inset-x-0"
          style={{ background: `linear-gradient(to bottom, var(--background) 38%, ${SKY[0]} 52%, ${SKY[1]} 64%, ${SKY[2]} 71%, ${SKY[3]} 77%)` }}
        />

        {clouds ? (
          <div {...layer(100, 10)} className={cn(band, "top-[27%] h-[27%]")}>
            <div
              ref={sky}
              className="size-full opacity-80"
              style={{ ...strip(pictures.clouds), backgroundPosition: "0 bottom" }}
            />
          </div>
        ) : null}

        {town ? <div {...layer(70, 14)} className={cn(band, "bottom-[24%] h-[31%] min-h-40")} style={strip(pictures.town)} /> : null}

        <div {...layer(40, 24)} className={cn(band, "bottom-0 h-[30%]")}>
          <div className="absolute inset-x-0 top-0 h-[62%]" style={strip(pictures.hills)} />
          <div className="absolute inset-x-0 top-[61%] bottom-[-20%]" style={{ background: LAND }} />
        </div>
      </div>

      {children ? (
        <div {...layer(140, 0)} className="relative z-10 will-change-transform">
          {children}
        </div>
      ) : null}

      {subject === null ? null : (
        <div {...layer(-80, 40)} className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex justify-center will-change-transform" style={{ height: "61%" }}>
          <div ref={riser} className="max-w-[70%]" style={{ width: subjectWidth }} aria-hidden={subject === undefined ? true : undefined}>
            {subject === undefined ? <Handset src={pictures.phone} /> : subject}
          </div>
        </div>
      )}

      {/* Grass at the front, over the lower part of whatever stands in it. */}
      <div {...layer(0, 56)} aria-hidden="true" className={cn(band, "bottom-0 z-20 h-[30%] min-h-44")}>
        <div ref={grass} className="size-full origin-bottom will-change-transform" style={strip(pictures.grass)} />
      </div>
    </section>
  )
}
